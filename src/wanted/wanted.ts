import type { EventBus } from '../engine/events';
import type { WantedBalance } from './balance';

/** Straftaten, die die Fahndung erhöhen. Ein Aufruf sagt, was passiert ist, nicht was folgt. */
export type Crime =
  | { kind: 'theft'; noticed: boolean }
  | { kind: 'police-collision'; speedKmh: number }
  | { kind: 'speeding'; speedKmh: number; sightedSeconds: number }
  | { kind: 'pedestrian'; noticed: boolean };

/** Was eine Streife in diesem Schritt beobachtet. */
export interface Observation {
  /** Eine Streife hat Sicht auf den Spieler. */
  sighted: boolean;
  /** Der Spieler steht im Versteck (Gasse, Garage) und niemand sieht ihn. */
  hidden: boolean;
}

export interface WantedEvents {
  /** Eine Straftat hat gezählt und das Level ggf. erhöht. */
  'crime:committed': { kind: Crime['kind']; stars: number };
  /** Das Fahndungslevel hat sich geändert. */
  'wanted:changed': { stars: number };
  /** Die Fahndung ist beendet (0 Sterne). */
  'wanted:cleared': Record<string, never>;
  /** Die letzte Streife hat den Spieler aus den Augen verloren. */
  'police:lost-sight': Record<string, never>;
}

/**
 * Fahndungszustand: Sterne, Straftaten mit Abklingzeit, Sichtverlust und Abbau.
 * Reine Logik. Sie kennt keine Positionen und keine Polizisten, nur was gemeldet wird.
 * Die Bewegung der Streifen kommt in einem eigenen Schritt dazu.
 */
export class WantedSystem {
  stars = 0;
  private readonly lastCounted = new Map<Crime['kind'], number>();
  private now = 0;
  private sightedLastStep = false;
  private secondsUnsighted = 0;
  private decayAccumulator = 0;

  constructor(
    private readonly balance: WantedBalance,
    private readonly bus: EventBus<WantedEvents>,
  ) {}

  /** Meldet eine Straftat. Gibt true zurück, wenn sie gezählt hat. */
  report(crime: Crime): boolean {
    if (!this.countsNow(crime)) return false;

    const before = this.stars;
    switch (crime.kind) {
      case 'theft':
      case 'pedestrian':
        if (!crime.noticed) return false;
        this.raise(1);
        break;
      case 'police-collision':
        if (crime.speedKmh <= this.balance.policeCollisionMinKmh) return false;
        this.raise(1);
        break;
      case 'speeding':
        // Raserei hebt nur von 0 auf 1 Stern. Mehr Sterne gibt sie nicht.
        if (crime.speedKmh <= this.balance.speedingThresholdKmh) return false;
        if (crime.sightedSeconds < this.balance.speedingSightS) return false;
        if (this.stars === 0) this.raise(1);
        break;
    }
    this.lastCounted.set(crime.kind, this.now);
    this.bus.emit('crime:committed', { kind: crime.kind, stars: this.stars });
    if (this.stars !== before) this.bus.emit('wanted:changed', { stars: this.stars });
    return true;
  }

  /**
   * Ein Simulationsschritt. Zählt die Zeit ohne Sicht, lässt Sterne abklingen und meldet Sichtverlust.
   * `dt` in Sekunden.
   */
  update(dt: number, obs: Observation): void {
    this.now += dt;

    if (obs.sighted) {
      this.secondsUnsighted = 0;
      this.decayAccumulator = 0;
      this.sightedLastStep = true;
      return;
    }
    if (this.sightedLastStep) this.bus.emit('police:lost-sight', {});
    this.sightedLastStep = false;
    if (this.stars === 0) return;

    this.secondsUnsighted += dt;
    if (this.secondsUnsighted < this.balance.decayDelayS) return;

    // Der Abbau beginnt nach der Wartezeit und läuft im Takt des Verstecks oder des Normalfalls.
    this.decayAccumulator += dt;
    const interval = obs.hidden ? this.balance.hiddenDecayIntervalS : this.balance.decayIntervalS;
    while (this.stars > 0 && this.decayAccumulator >= interval) {
      this.decayAccumulator -= interval;
      this.stars -= 1;
      this.bus.emit('wanted:changed', { stars: this.stars });
    }
    if (this.stars === 0) {
      this.decayAccumulator = 0;
      this.bus.emit('wanted:cleared', {});
    }
  }

  /**
   * Setzt die Sterne direkt, nur für Entwicklung (Plan Abschnitt 11, Debug-Befehle). Der Wert
   * wird auf 0 bis maxStars begrenzt. Der Abbau zählt danach neu.
   */
  setStars(stars: number): void {
    const next = Math.min(this.balance.maxStars, Math.max(0, Math.round(stars)));
    if (next === this.stars) return;
    this.stars = next;
    this.decayAccumulator = 0;
    this.secondsUnsighted = 0;
    if (next === 0) this.bus.emit('wanted:cleared', {});
    else this.bus.emit('wanted:changed', { stars: next });
  }

  /** Setzt die Fahndung zurück, etwa nach einer Festnahme. Sendet `wanted:cleared`, wenn es welche gab. */
  clear(): void {
    if (this.stars === 0) return;
    this.stars = 0;
    this.decayAccumulator = 0;
    this.secondsUnsighted = 0;
    this.bus.emit('wanted:cleared', {});
  }

  private raise(amount: number): void {
    this.stars = Math.min(this.balance.maxStars, this.stars + amount);
  }

  /** Dieselbe Straftat zählt erst nach der Abklingzeit erneut. */
  private countsNow(crime: Crime): boolean {
    const last = this.lastCounted.get(crime.kind);
    return last === undefined || this.now - last >= this.balance.repeatCooldownS;
  }
}
