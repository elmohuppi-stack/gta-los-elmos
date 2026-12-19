import { describe, it, expect, beforeEach } from 'vitest';
import BALANCE_DATA from '../../data/balance.json';
import { EventBus } from '../../src/engine/events';
import { parseBalance } from '../../src/wanted/balance';
import { WantedSystem, type WantedEvents, type Observation } from '../../src/wanted/wanted';

const DT = 1 / 60;
const SIGHTED: Observation = { sighted: true, hidden: false };
const UNSEEN: Observation = { sighted: false, hidden: false };
const HIDDEN: Observation = { sighted: false, hidden: true };

describe('Fahndung', () => {
  let bus: EventBus<WantedEvents>;
  let wanted: WantedSystem;
  let log: { type: string; payload: unknown }[];

  beforeEach(() => {
    bus = new EventBus<WantedEvents>();
    log = [];
    const balance = parseBalance(BALANCE_DATA).wanted;
    wanted = new WantedSystem(balance, bus);
    const types = ['crime:committed', 'wanted:changed', 'wanted:cleared', 'police:lost-sight'] as const;
    for (const type of types) bus.on(type, (payload) => log.push({ type, payload }));
  });

  /** Läuft `seconds` Sekunden mit der gleichen Beobachtung. */
  function run(seconds: number, obs: Observation): void {
    for (let t = 0; t < seconds; t += DT) wanted.update(DT, obs);
  }

  describe('Straftaten', () => {
    it('zählt einen bemerkten Diebstahl als einen Stern', () => {
      expect(wanted.report({ kind: 'theft', noticed: true })).toBe(true);
      expect(wanted.stars).toBe(1);
      expect(log.map((e) => e.type)).toEqual(['crime:committed', 'wanted:changed']);
    });

    it('zählt einen unbemerkten Diebstahl nicht', () => {
      expect(wanted.report({ kind: 'theft', noticed: false })).toBe(false);
      expect(wanted.stars).toBe(0);
      expect(log).toEqual([]);
    });

    it('zählt dieselbe Straftat erst nach der Abklingzeit von 10 s erneut', () => {
      wanted.report({ kind: 'pedestrian', noticed: true });
      run(5, UNSEEN);
      expect(wanted.report({ kind: 'pedestrian', noticed: true })).toBe(false);
      run(5.5, UNSEEN);
      expect(wanted.report({ kind: 'pedestrian', noticed: true })).toBe(true);
      expect(wanted.stars).toBe(2);
    });

    it('zählt Kollisionen mit der Polizei nur über 20 km/h', () => {
      expect(wanted.report({ kind: 'police-collision', speedKmh: 15 })).toBe(false);
      expect(wanted.report({ kind: 'police-collision', speedKmh: 35 })).toBe(true);
      expect(wanted.stars).toBe(1);
    });

    it('hebt Raserei nur von 0 auf 1 Stern und braucht zwei Sekunden Sicht', () => {
      expect(wanted.report({ kind: 'speeding', speedKmh: 120, sightedSeconds: 1 })).toBe(false);
      expect(wanted.report({ kind: 'speeding', speedKmh: 120, sightedSeconds: 2 })).toBe(true);
      expect(wanted.stars).toBe(1);
      run(10, UNSEEN); // Zehn Sekunden Abstand, damit die Abklingzeit der Straftat vorbei ist.
      wanted.report({ kind: 'theft', noticed: true });
      expect(wanted.stars).toBe(2);
      wanted.report({ kind: 'speeding', speedKmh: 120, sightedSeconds: 3 });
      expect(wanted.stars).toBe(2);
    });

    it('steigt nie über das Maximum der Phase', () => {
      for (let i = 0; i < 6; i++) {
        wanted.report({ kind: 'police-collision', speedKmh: 50 });
        run(10.1, UNSEEN);
      }
      expect(wanted.stars).toBe(3);
    });
  });

  describe('Sichtverlust und Abbau', () => {
    beforeEach(() => {
      wanted.report({ kind: 'theft', noticed: true });
      wanted.report({ kind: 'police-collision', speedKmh: 50 });
      run(10.1, UNSEEN);
      log = [];
    });

    it('baut nach 5 s ohne Sicht einen Stern in 15 s ab', () => {
      expect(wanted.stars).toBe(2);
      run(5 + 15 + 0.1, UNSEEN);
      expect(wanted.stars).toBe(1);
      expect(log.some((e) => e.type === 'wanted:changed' && (e.payload as { stars: number }).stars === 1)).toBe(true);
    });

    it('baut im Versteck schneller ab, im Takt von 5 s', () => {
      // Nach dem Setup sind 10 s ohne Sicht vergangen, davon 5 s im Abbau-Takt.
      // Im Versteck fällt der Stern schon nach weiteren 0.2 s, im Normalfall nach 15 s.
      run(0.2, HIDDEN);
      expect(wanted.stars).toBe(1);
    });

    it('baut ohne Versteck nicht sofort ab', () => {
      run(0.2, UNSEEN);
      expect(wanted.stars).toBe(2);
    });

    it('beendet die Fahndung bei 0 Sternen mit einem Ereignis', () => {
      run(5 + 15 + 15 + 0.2, UNSEEN);
      expect(wanted.stars).toBe(0);
      expect(log.map((e) => e.type)).toContain('wanted:cleared');
    });

    it('setzt den Abbau zurück, wenn eine Streife den Spieler wieder sieht', () => {
      wanted.update(DT, SIGHTED);
      // Zehn Sekunden nach dem letzten Sichtkontakt: der Abbau hat noch nicht begonnen, also keine Änderung.
      run(10, UNSEEN);
      expect(wanted.stars).toBe(2);
    });

    it('meldet den Sichtverlust genau einmal beim Übergang', () => {
      wanted.update(DT, SIGHTED);
      log = [];
      run(1, UNSEEN);
      expect(log.filter((e) => e.type === 'police:lost-sight')).toHaveLength(1);
    });
  });

  it('setStars begrenzt auf 0 bis maxStars und meldet die Änderung', () => {
    const bus = new EventBus<WantedEvents>();
    const changed: number[] = [];
    bus.on('wanted:changed', (e) => changed.push(e.stars));
    const max = parseBalance(BALANCE_DATA).wanted.maxStars;
    const w = new WantedSystem(parseBalance(BALANCE_DATA).wanted, bus);
    w.setStars(9);
    expect(w.stars).toBe(max);
    w.setStars(-2);
    expect(w.stars).toBe(0);
    // Erst der Wert nach oben, dann der Abbau auf 0. Gleiche Werte melden nichts.
    w.setStars(0);
    expect(changed).toEqual([max]);
  });
});
