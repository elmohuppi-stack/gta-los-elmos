import { describe, it, expect } from 'vitest';
import { PoliceOfficer, type OfficerContext } from '../../src/police/officer';
import type { Point } from '../../src/police/geometry';

const ROUTE: Point[] = [
  { x: 0, z: 0 },
  { x: 100, z: 0 },
  { x: 100, z: 100 },
  { x: 0, z: 100 },
];

function ctx(overrides: Partial<OfficerContext> = {}): OfficerContext {
  return {
    dt: 1 / 60,
    player: { x: 50, z: 50, vx: 0, vz: 0 },
    sees: false,
    wanted: false,
    reachedM: 8,
    lookAheadS: 0.5,
    searchS: 10,
    ...overrides,
  };
}

describe('Streife: Zustandsautomat', () => {
  it('patrouilliert ohne Fahndung und hält das Patrouillentempo', () => {
    const officer = new PoliceOfficer(ROUTE, 50, 120);
    const order = officer.decide({ x: 0, z: 0 }, ctx());
    expect(officer.state).toBe('patrol');
    expect(order.desiredKmh).toBe(50);
    // Am Startpunkt erreicht, also zielt sie auf den nächsten Wegpunkt.
    expect(order.target).toEqual(ROUTE[1]);
  });

  it('beginnt die Verfolgung, wenn Fahndung und Sicht zusammenkommen', () => {
    const officer = new PoliceOfficer(ROUTE, 50, 120);
    const order = officer.decide({ x: 40, z: 40 }, ctx({ wanted: true, sees: true }));
    expect(officer.state).toBe('pursuit');
    expect(order.desiredKmh).toBe(120);
  });

  it('zielt in der Verfolgung auf die vorausberechnete Position des Spielers', () => {
    const officer = new PoliceOfficer(ROUTE, 50, 120);
    const order = officer.decide(
      { x: 40, z: 40 },
      ctx({ wanted: true, sees: true, player: { x: 50, z: 50, vx: 10, vz: 0 } }),
    );
    expect(order.target.x).toBeCloseTo(55, 9);
    expect(order.target.z).toBeCloseTo(50, 9);
  });

  it('sucht bei Sichtverlust zur letzten bekannten Position', () => {
    const officer = new PoliceOfficer(ROUTE, 50, 120);
    officer.decide({ x: 40, z: 40 }, ctx({ wanted: true, sees: true, player: { x: 60, z: 60, vx: 0, vz: 0 } }));
    const order = officer.decide({ x: 40, z: 40 }, ctx({ wanted: true, sees: false, player: { x: 90, z: 90, vx: 0, vz: 0 } }));
    expect(officer.state).toBe('search');
    expect(order.target).toEqual({ x: 60, z: 60 });
  });

  it('kehrt nach der Suchzeit auf die Route zurück', () => {
    const officer = new PoliceOfficer(ROUTE, 50, 120);
    officer.decide({ x: 40, z: 40 }, ctx({ wanted: true, sees: true }));
    officer.decide({ x: 40, z: 40 }, ctx({ wanted: true, sees: false, searchS: 0.05 }));
    for (let i = 0; i < 10; i++) {
      officer.decide({ x: 40, z: 40 }, ctx({ wanted: true, sees: false, searchS: 0.05 }));
    }
    expect(officer.state).toBe('return');
  });

  it('kehrt nach Abklingen der Fahndung sofort zurück zur Route', () => {
    const officer = new PoliceOfficer(ROUTE, 50, 120);
    officer.decide({ x: 40, z: 40 }, ctx({ wanted: true, sees: true }));
    officer.decide({ x: 40, z: 40 }, ctx({ wanted: false }));
    expect(officer.state).toBe('return');
    // Am nächsten Wegpunkt angekommen: wieder Patrouille.
    officer.decide({ x: 100, z: 0 }, ctx({ wanted: false }));
    expect(officer.state).toBe('patrol');
  });

  it('nimmt eine zugeteilte Verfolgung auch ohne Sicht auf (fährt zur letzten Position)', () => {
    const officer = new PoliceOfficer(ROUTE, 50, 120);
    officer.assignPursuit({ x: 70, z: 20 });
    const order = officer.decide({ x: 0, z: 0 }, ctx({ wanted: true, sees: false }));
    expect(officer.state).toBe('search');
    expect(order.target).toEqual({ x: 70, z: 20 });
  });
});
