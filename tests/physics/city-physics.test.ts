import { describe, it, expect } from 'vitest';
import CITY_TEXT from '../../data/city.txt?raw';
import VEHICLE_DATA from '../../data/vehicles.json';
import { createPhysicsWorld } from '../../src/physics/rapier';
import { addCityColliders } from '../../src/physics/city-colliders';
import { addTrackColliders } from '../../src/physics/track';
import { createOnFoot, FOOT_HEIGHT } from '../../src/player/on-foot';
import { createRaycastVehicle } from '../../src/vehicles/raycast-vehicle';
import { parseVehicleCatalog } from '../../src/vehicles/catalog';
import { parseCityGrid } from '../../src/world/city-grid';
import { buildCityLayout } from '../../src/world/city-layout';

const DT = 1 / 60;

async function cityWorld() {
  const world = await createPhysicsWorld();
  addTrackColliders(world, { wall: false });
  const layout = buildCityLayout(parseCityGrid(CITY_TEXT));
  addCityColliders(world, layout);
  return world;
}

describe('Stadt-Kollision: Spielfigur', () => {
  it('bleibt vor einem Gebäude stehen', async () => {
    const world = await cityWorld();
    // Straße bei x = 0, Blick nach +x. Bei z = -100 liegt rechts die Polizeistation (Felder x 2 bis 4).
    const player = createOnFoot(world, -120, FOOT_HEIGHT + 0.2, -100, Math.PI / 2);
    for (let i = 0; i < 4 * 60; i++) {
      player.step({ forward: 1, strafe: 0, run: true }, false, DT);
      world.step();
    }
    const p = player.position();
    // Die Wand der Polizeistation liegt bei x = -105. Die Kapsel hat 0.35 m Radius.
    expect(p.x).toBeLessThan(-105);
    expect(p.x).toBeGreaterThan(-106);
    expect(p.y).toBeGreaterThan(FOOT_HEIGHT - 0.1);
    expect(p.y).toBeLessThan(FOOT_HEIGHT + 0.5);
  });

  it('steigt über den Bordstein, ohne zu springen', async () => {
    const world = await cityWorld();
    // Bordstein bei x = -115 (Gehweg in Spalte 1). Die Figur läuft von der Straße darauf zu.
    const player = createOnFoot(world, -118, FOOT_HEIGHT + 0.2, -100, Math.PI / 2);
    // Gehen mit 2.5 m/s: in 2.5 s rund 6 m, die Figur steht danach auf dem Gehweg.
    for (let i = 0; i < 2.5 * 60; i++) {
      player.step({ forward: 1, strafe: 0, run: false }, false, DT);
      world.step();
    }
    const p = player.position();
    expect(p.x).toBeGreaterThan(-113);
    // Auf dem Bordstein (0.15 m) steht der Mittelpunkt etwa 0.15 m höher.
    expect(p.y).toBeGreaterThan(FOOT_HEIGHT + 0.1);
  });
});

describe('Stadt-Kollision: Fahrzeug', () => {
  it('fährt nicht durch ein Gebäude', async () => {
    const world = await cityWorld();
    const spec = parseVehicleCatalog(VEHICLE_DATA).find((v) => v.id === 'kleinwagen')!;
    const car = createRaycastVehicle(world, { x: -120, y: 1.2, z: -100, yaw: Math.PI / 2 }, spec);
    for (let i = 0; i < 8 * 60; i++) {
      car.step({ throttle: 1, brake: 0, steer: 0, handbrake: false }, DT);
      world.step();
    }
    const t = car.body.translation();
    // Die Front liegt ungefähr 1.9 m vor dem Mittelpunkt. Sie darf die Wand bei x = -105 nicht überschreiten.
    expect(t.x + spec.chassis.hz).toBeLessThan(-104.5);
    expect(t.x).toBeGreaterThan(-115);
  });
});

