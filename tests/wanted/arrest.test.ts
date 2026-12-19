import { describe, it, expect, beforeEach } from 'vitest';
import BALANCE_DATA from '../../data/balance.json';
import { EventBus } from '../../src/engine/events';
import { parseBalance } from '../../src/wanted/balance';
import { ArrestProgress, type ArrestEvents, type ArrestState } from '../../src/wanted/arrest';

const DT = 1 / 60;

describe('Festnahme', () => {
  let bus: EventBus<ArrestEvents>;
  let arrested: number;
  let progress: ArrestProgress;

  beforeEach(() => {
    bus = new EventBus<ArrestEvents>();
    arrested = 0;
    bus.on('player:arrested', () => arrested++);
    progress = new ArrestProgress(parseBalance(BALANCE_DATA).arrest, bus);
  });

  function run(seconds: number, state: ArrestState): void {
    for (let t = 0; t < seconds; t += DT) progress.update(DT, state);
  }

  const IN_CAR_STOPPED_NEAR: ArrestState = {
    inVehicle: true,
    speedKmh: 0,
    nearestPoliceM: 4,
    policeSights: false,
  };
  const ON_FOOT_SEEN: ArrestState = {
    inVehicle: false,
    speedKmh: 0,
    nearestPoliceM: 6,
    policeSights: true,
  };

  it('nimmt im Auto fest, wenn es steht und eine Streife höchstens 6 m entfernt ist', () => {
    run(3.05, IN_CAR_STOPPED_NEAR);
    expect(arrested).toBe(1);
  });

  it('nimmt zu Fuß fest, wenn eine Streife mit Sicht höchstens 8 m entfernt ist', () => {
    run(3.05, ON_FOOT_SEEN);
    expect(arrested).toBe(1);
  });

  it('braucht zu Fuß Sicht, sonst keine Festnahme', () => {
    run(5, { ...ON_FOOT_SEEN, policeSights: false });
    expect(arrested).toBe(0);
    expect(progress.progress()).toBe(0);
  });

  it('setzt den Fortschritt zurück, wenn der Spieler losfährt', () => {
    run(2, IN_CAR_STOPPED_NEAR);
    expect(progress.progress()).toBeGreaterThan(0.5);
    run(0.1, { ...IN_CAR_STOPPED_NEAR, speedKmh: 30 });
    expect(progress.progress()).toBe(0);
    run(2, IN_CAR_STOPPED_NEAR);
    expect(arrested).toBe(0);
  });

  it('meldet die Festnahme nur einmal, bis sie zurückgesetzt wird', () => {
    run(4, IN_CAR_STOPPED_NEAR);
    run(4, IN_CAR_STOPPED_NEAR);
    expect(arrested).toBe(1);
    progress.reset();
    run(3.05, IN_CAR_STOPPED_NEAR);
    expect(arrested).toBe(2);
  });
});
