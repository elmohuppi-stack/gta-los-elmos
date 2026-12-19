import type { EventBus } from '../engine/events';
import type { ArrestBalance } from './balance';

/** Was für die Festnahme gerade zählt. */
export interface ArrestState {
  /** Der Spieler sitzt im Auto. */
  inVehicle: boolean;
  speedKmh: number;
  /** Abstand zur nächsten Streife in m, oder undefined, wenn keine in der Nähe ist. */
  nearestPoliceM: number | undefined;
  /** Die nächste Streife hat Sicht auf den Spieler. */
  policeSights: boolean;
}

export interface ArrestEvents {
  'player:arrested': Record<string, never>;
}

/**
 * Fortschritt der Festnahme (Plan Abschnitt 6.6). Die Bedingung muss `durationS` lang ohne
 * Unterbrechung gelten. Wer losfährt oder wegläuft, setzt den Fortschritt zurück.
 */
export class ArrestProgress {
  private elapsed = 0;
  private done = false;

  constructor(
    private readonly balance: ArrestBalance,
    private readonly bus: EventBus<ArrestEvents>,
  ) {}

  /** Anteil bis zur Festnahme, 0 bis 1. */
  progress(): number {
    return Math.min(1, this.elapsed / this.balance.durationS);
  }

  /** Ein Schritt. Sendet `player:arrested` einmal, wenn der Fortschritt voll ist. */
  update(dt: number, state: ArrestState): void {
    if (this.done) return;
    if (!this.conditionHolds(state)) {
      this.elapsed = 0;
      return;
    }
    this.elapsed += dt;
    if (this.elapsed >= this.balance.durationS) {
      this.done = true;
      this.bus.emit('player:arrested', {});
    }
  }

  /** Setzt den Fortschritt nach einer Festnahme oder einem Neustart zurück. */
  reset(): void {
    this.elapsed = 0;
    this.done = false;
  }

  private conditionHolds(s: ArrestState): boolean {
    if (s.nearestPoliceM === undefined) return false;
    if (s.inVehicle) {
      return s.speedKmh < this.balance.vehicleMaxKmh && s.nearestPoliceM <= this.balance.vehicleMaxDistanceM;
    }
    return s.policeSights && s.nearestPoliceM <= this.balance.footMaxDistanceM;
  }
}
