import { describe, it, expect } from 'vitest';
import { createPhysicsWorld } from '../../src/physics/rapier';
import { addTrackColliders, TRACK } from '../../src/physics/track';
import { createSpikeVehicle, type SpikeVariant } from '../../src/vehicles/create';
import type { Spawn, VehicleDriver } from '../../src/vehicles/driver';
import type { DriveInput } from '../../src/engine/input';
import { CHASSIS } from '../../src/vehicles/params';
import type { RAPIER } from '../../src/physics/rapier';

const DT = 1 / 60;
const SPAWN: Spawn = { x: 0, y: 1.2, z: -80, yaw: 0 };
const NO_INPUT: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
const GAS: DriveInput = { ...NO_INPUT, throttle: 1 };

interface Sim {
  world: RAPIER.World;
  vehicle: VehicleDriver;
  time: number;
}

async function setup(variant: SpikeVariant, spawn: Spawn = SPAWN, wall = true): Promise<Sim> {
  const world = await createPhysicsWorld();
  addTrackColliders(world, { wall });
  const vehicle = createSpikeVehicle(variant, world, spawn);
  return { world, vehicle, time: 0 };
}

function advance(sim: Sim, seconds: number, input: DriveInput | ((t: number) => DriveInput)): void {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    const inp = typeof input === 'function' ? input(sim.time) : input;
    sim.vehicle.step(inp, DT);
    sim.world.step();
    sim.time += DT;
  }
}

function position(sim: Sim): { x: number; y: number; z: number } {
  return sim.vehicle.body.translation();
}

describe.each<SpikeVariant>(['raycast', 'arcade'])('Fahrzeug-Spike: Variante %s', (variant) => {
  it('beschleunigt von 0 auf 100 km/h', async () => {
    // Ohne Mauer, damit die Messung nicht vom Aufprall abhängt.
    const sim = await setup(variant, { ...SPAWN, z: -190 }, false);
    let t100: number | undefined;
    const maxSeconds = 60;
    while (sim.time < maxSeconds && t100 === undefined) {
      advance(sim, DT, GAS);
      if (sim.vehicle.speedKmh() >= 100) t100 = sim.time;
    }
    console.log(`[${variant}] 0–100 km/h: ${t100?.toFixed(2) ?? 'nicht erreicht'} s`);
    expect(t100).toBeDefined();
    expect(t100!).toBeLessThan(30);
  });

  it('erreicht die Höchstgeschwindigkeit ungefähr', async () => {
    // Ohne Mauer und mit langer Anlaufstrecke.
    const sim = await setup(variant, { ...SPAWN, z: -190 }, false);
    advance(sim, 40, GAS);
    const v = sim.vehicle.speedKmh();
    console.log(`[${variant}] Tempo nach 40 s Vollgas: ${v.toFixed(1)} km/h`);
    expect(v).toBeGreaterThan(100);
  });

  it('fährt geradeaus in +z-Richtung', async () => {
    const sim = await setup(variant);
    const start = position(sim);
    advance(sim, 5, GAS);
    const end = position(sim);
    expect(end.z - start.z).toBeGreaterThan(10);
    expect(Math.abs(end.x - start.x)).toBeLessThan(0.5);
  });

  it('lenkt bei Fahrt nach rechts (+x)', async () => {
    const sim = await setup(variant, { ...SPAWN, z: -190 }, false);
    advance(sim, 4, { ...NO_INPUT, throttle: 0.6 });
    const before = position(sim);
    advance(sim, 3, { ...NO_INPUT, throttle: 0.6, steer: 1 });
    const after = position(sim);
    const lateral = after.x - before.x;
    console.log(`[${variant}] Seitenversatz bei Lenkung für 3 s: ${lateral.toFixed(2)} m`);
    expect(Math.abs(lateral)).toBeGreaterThan(2);
  });

  it('bleibt bei Kurvenfahrt mit 100 km/h auf den Rädern', async () => {
    const sim = await setup(variant, { ...SPAWN, z: -190 }, false);
    let t = 0;
    while (sim.vehicle.speedKmh() < 100 && t < 40) {
      advance(sim, DT, GAS);
      t += DT;
    }
    let minUpY = 1;
    advance(sim, 4, () => {
      const q = sim.vehicle.body.rotation();
      minUpY = Math.min(minUpY, 1 - 2 * (q.x * q.x + q.z * q.z));
      return { ...NO_INPUT, throttle: 0.4, steer: 1 };
    });
    const tiltDeg = (Math.acos(Math.max(-1, Math.min(1, minUpY))) * 180) / Math.PI;
    console.log(`[${variant}] Kurve bei ~100 km/h: maximale Neigung ${tiltDeg.toFixed(1)}°, Tempo danach ${sim.vehicle.speedKmh().toFixed(1)} km/h`);
    expect(minUpY).toBeGreaterThan(0.9);
  });

  it('prallt bei 200 km/h gegen die Mauer ohne Durchdringen', async () => {
    // Geschwindigkeit direkt setzen, weil die Motorkraft nur bis 140 km/h reicht.
    const sim = await setup(variant, { ...SPAWN, z: -40 });
    sim.vehicle.body.setLinvel({ x: 0, y: 0, z: 200 / 3.6 }, true);
    advance(sim, 2, NO_INPUT);
    const penetration = position(sim).z + CHASSIS.hz - (TRACK.wallCenterZ - TRACK.wallHalfZ);
    console.log(`[${variant}] Aufprall bei 200 km/h: Eindringtiefe ${penetration.toFixed(3)} m, danach ${sim.vehicle.speedKmh().toFixed(1)} km/h`);
    expect(penetration).toBeLessThan(0.1);
  });

  it('wird an der Mauer gestoppt und dringt nicht durch', async () => {
    const sim = await setup(variant);
    let maxSpeed = 0;
    advance(sim, 25, () => {
      maxSpeed = Math.max(maxSpeed, sim.vehicle.speedKmh());
      return GAS;
    });
    const front = position(sim).z + CHASSIS.hz;
    const wallFace = TRACK.wallCenterZ - TRACK.wallHalfZ;
    const penetration = front - wallFace;
    console.log(
      `[${variant}] Maximaltempo vor Aufprall: ${maxSpeed.toFixed(1)} km/h, Eindringtiefe: ${penetration.toFixed(3)} m`,
    );
    expect(penetration).toBeLessThan(0.1);
    expect(sim.vehicle.speedKmh()).toBeLessThan(15);
  });
});
