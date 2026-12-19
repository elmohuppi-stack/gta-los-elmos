import { describe, it, expect } from 'vitest';
import { isStreetPosition } from '../../src/world/city-grid';
import { CITY_METERS, METERS_PER_CELL } from '../../src/world/city-dimensions';
import { densify, inSightCone, patrolRoutes, pickSpawnSpot, steerToward, wrapAngle, yawTo } from '../../src/police/geometry';

/** Feldkoordinaten eines Punktes in Metern. */
function cellOf(p: { x: number; z: number }) {
  return {
    cx: Math.floor((p.x + CITY_METERS / 2) / METERS_PER_CELL),
    cy: Math.floor((p.z + CITY_METERS / 2) / METERS_PER_CELL),
  };
}

describe('Streifen: Routen', () => {
  it('hat zwei geschlossene Routen, die auf Straßen liegen', () => {
    const routes = patrolRoutes();
    expect(routes).toHaveLength(2);
    for (const route of routes) {
      expect(route).toHaveLength(4);
      for (const p of route) {
        const { cx, cy } = cellOf(p);
        expect(isStreetPosition(cx, cy), `(${cx}, ${cy})`).toBe(true);
      }
    }
  });

  it('verteilt Punkte entlang der Route in etwa gleichen Abständen', () => {
    const [outer] = patrolRoutes();
    const points = densify(outer, 20);
    expect(points.length).toBeGreaterThan(40);
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(21);
    }
  });
});

describe('Streifen: Winkel und Blickrichtung', () => {
  it('bringt Winkel auf den Bereich (-π, π]', () => {
    expect(wrapAngle(3 * Math.PI)).toBeCloseTo(Math.PI, 9);
    expect(wrapAngle(-3 * Math.PI)).toBeCloseTo(Math.PI, 9);
    expect(wrapAngle(0.3)).toBeCloseTo(0.3, 9);
  });

  it('gibt die Richtung zu einem Punkt als yaw (0 = +z)', () => {
    expect(yawTo({ x: 0, z: 0 }, { x: 0, z: 5 })).toBeCloseTo(0, 9);
    expect(yawTo({ x: 0, z: 0 }, { x: 5, z: 0 })).toBeCloseTo(Math.PI / 2, 9);
  });
});

describe('Streifen: Sichtkegel', () => {
  const from = { x: 0, z: 0, yaw: 0 };

  it('sieht geradeaus innerhalb der Reichweite', () => {
    expect(inSightCone(from, { x: 0, z: 50 }, 80, 120)).toBe(true);
  });

  it('sieht nicht weiter als die Reichweite', () => {
    expect(inSightCone(from, { x: 0, z: 90 }, 80, 120)).toBe(false);
  });

  it('sieht nicht hinter sich, aber am Rand des 120-Grad-Kegels', () => {
    expect(inSightCone(from, { x: 0, z: -10 }, 80, 120)).toBe(false);
    // 55 Grad zur Seite liegt noch innerhalb des halben Kegels (60 Grad).
    const side = { x: 10 * Math.sin((55 * Math.PI) / 180), z: 10 * Math.cos((55 * Math.PI) / 180) };
    expect(inSightCone(from, side, 80, 120)).toBe(true);
    const wide = { x: 10 * Math.sin((70 * Math.PI) / 180), z: 10 * Math.cos((70 * Math.PI) / 180) };
    expect(inSightCone(from, wide, 80, 120)).toBe(false);
  });
});

describe('Streifen: Lenkung', () => {
  it('lenkt bei einem Ziel genau voraus nicht und gibt Gas', () => {
    const cmd = steerToward({ x: 0, z: 0 }, 0, { x: 0, z: 40 }, 20, 50);
    expect(Math.abs(cmd.steer)).toBeLessThan(0.01);
    expect(cmd.throttle).toBe(1);
  });

  it('bremst, wenn es schneller als gewünscht fährt', () => {
    const cmd = steerToward({ x: 0, z: 0 }, 0, { x: 0, z: 40 }, 90, 50);
    expect(cmd.throttle).toBe(0);
    expect(cmd.brake).toBeGreaterThan(0);
  });
});

describe('Streifen: Spawnpunkt', () => {
  it('wählt einen Punkt im Abstand und außerhalb des Blickfelds', () => {
    const player = { x: 0, z: 0, yaw: 0 };
    const candidates = [
      { x: 0, z: 100 }, // vor dem Spieler, im Blickfeld
      { x: 0, z: -180 }, // hinten, weit genug
      { x: 0, z: -50 }, // hinten, zu nah
    ];
    expect(pickSpawnSpot(candidates, player, 150, 250)).toEqual({ x: 0, z: -180 });
  });

  it('gibt nichts zurück, wenn kein Punkt passt', () => {
    expect(pickSpawnSpot([{ x: 0, z: 10 }], { x: 0, z: 0, yaw: 0 }, 150, 250)).toBeUndefined();
  });
});

it('hat die Stadt zur Prüfung in Metern', () => {
  expect(CITY_METERS).toBe(250);
});
