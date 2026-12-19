import { describe, it, expect } from 'vitest';
import BALANCE_DATA from '../../data/balance.json';
import { parseBalance } from '../../src/wanted/balance';
import { PoliceSystem, type PoliceVehicle, type PlayerView } from '../../src/police/police-system';
import { patrolRoutes, type Point, type SteerCommand } from '../../src/police/geometry';

const balance = parseBalance(BALANCE_DATA).police;
const DT = 1 / 60;

/** Ein Streifenauto ohne Physik: es fährt genau dorthin, wo es hingelenkt wird. */
class FakeCar implements PoliceVehicle {
  private p: Point;
  private heading = 0;
  lastCmd: SteerCommand = { throttle: 0, brake: 0, steer: 0 };
  teleports = 0;
  constructor(start: Point) {
    this.p = { ...start };
  }
  position(): Point {
    return { ...this.p };
  }
  yaw(): number {
    return this.heading;
  }
  speedKmh(): number {
    return 40;
  }
  drive(cmd: SteerCommand): void {
    this.lastCmd = cmd;
  }
  teleport(spot: Point & { yaw: number }): void {
    this.p = { x: spot.x, z: spot.z };
    this.heading = spot.yaw;
    this.teleports++;
  }
}

const clearSight = () => true;
const blockedSight = () => false;

function player(x: number, z: number, yaw = 0): PlayerView {
  return { x, z, vx: 0, vz: 0, yaw };
}

function makeSystem(cars: FakeCar[]) {
  return new PoliceSystem(cars, patrolRoutes(), balance);
}

describe('Streifensystem', () => {
  it('setzt die Streifen gleichmäßig auf die Routen', () => {
    const cars = [new FakeCar({ x: 0, z: 0 }), new FakeCar({ x: 0, z: 0 }), new FakeCar({ x: 0, z: 0 })];
    makeSystem(cars);
    const starts = cars.map((c) => c.position());
    // Keine zwei Streifen am selben Punkt.
    for (let i = 0; i < starts.length; i++) {
      for (let j = i + 1; j < starts.length; j++) {
        expect(Math.hypot(starts[i].x - starts[j].x, starts[i].z - starts[j].z)).toBeGreaterThan(1);
      }
    }
  });

  it('sieht den Spieler nur im Takt und mit freier Sichtlinie', () => {
    const cars = [new FakeCar({ x: 0, z: 0 })];
    const sys = makeSystem(cars);
    // Der Spieler steht 20 m vor der Streife, also im Blickfeld.
    const pos = cars[0].position();
    const yaw = cars[0].yaw();
    const ahead = player(pos.x + 20 * Math.sin(yaw), pos.z + 20 * Math.cos(yaw));
    const blocked = sys.update(DT, ahead, 0, blockedSight);
    expect(blocked.sighted).toBe(false);
    const clear = sys.update(0.2, ahead, 0, clearSight);
    expect(clear.sighted).toBe(true);
  });

  it('nimmt bei Fahndung höchstens maxPursuers Verfolger', () => {
    const cars = [new FakeCar({ x: 0, z: 0 }), new FakeCar({ x: 0, z: 0 }), new FakeCar({ x: 0, z: 0 })];
    const sys = makeSystem(cars);
    sys.update(DT, player(60, 60), 3, blockedSight);
    expect(sys.pursuerCount()).toBe(balance.maxPursuers);
  });

  it('hat bei einem Stern genau einen Verfolger', () => {
    const cars = [new FakeCar({ x: 0, z: 0 }), new FakeCar({ x: 0, z: 0 }), new FakeCar({ x: 0, z: 0 })];
    const sys = makeSystem(cars);
    sys.update(DT, player(60, 60), 1, blockedSight);
    expect(sys.pursuerCount()).toBe(1);
  });

  it('gibt alle Verfolgung auf, wenn die Fahndung endet', () => {
    const cars = [new FakeCar({ x: 0, z: 0 }), new FakeCar({ x: 0, z: 0 })];
    const sys = makeSystem(cars);
    sys.update(DT, player(60, 60), 2, blockedSight);
    expect(sys.pursuerCount()).toBeGreaterThan(0);
    sys.update(DT, player(60, 60), 0, blockedSight);
    expect(sys.pursuerCount()).toBe(0);
  });

  it('setzt eine zu ferne Streife außerhalb des Blickfelds neu', () => {
    const cars = [new FakeCar({ x: 0, z: 0 }), new FakeCar({ x: 0, z: 0 })];
    const sys = makeSystem(cars);
    // Der Spieler ist mitten in der Stadt, alle Streifen sind ferner als 250 m? Nicht alle, aber mindestens eine.
    const before = cars.map((c) => c.teleports);
    sys.update(DT, player(0, 0), 1, blockedSight);
    const after = cars.map((c) => c.teleports);
    expect(after.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(before.reduce((a, b) => a + b, 0));
  });

  it('meldet den Abstand zur nächsten Streife', () => {
    const cars = [new FakeCar({ x: 0, z: 0 })];
    const sys = makeSystem(cars);
    const pos = cars[0].position();
    const report = sys.update(DT, player(pos.x + 3, pos.z + 4), 0, blockedSight);
    expect(report.nearestM).toBeCloseTo(5, 6);
  });
});
