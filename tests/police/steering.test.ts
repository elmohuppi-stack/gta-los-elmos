import { describe, it, expect } from 'vitest';
import VEHICLE_DATA from '../../data/vehicles.json';
import { createPhysicsWorld } from '../../src/physics/rapier';
import { addTrackColliders } from '../../src/physics/track';
import { parseVehicleCatalog } from '../../src/vehicles/catalog';
import { createRaycastVehicle } from '../../src/vehicles/raycast-vehicle';
import { steerToward, wrapAngle, yawTo, type Point } from '../../src/police/geometry';

const DT = 1 / 60;

/**
 * Fährt ein echtes Auto mit der Verfolgungslenkung zum Ziel und gibt Start- und Endzustand zurück.
 * Nach 4 s hat sich das Auto auf das Ziel ausgerichtet. Danach kreist es am Ziel, weil die
 * Lenkung dort kein Anhalten kennt (Streifen bekommen immer ein neues Ziel).
 */
async function drive(target: Point, seconds: number) {
  const world = await createPhysicsWorld();
  addTrackColliders(world, { wall: false });
  const spec = parseVehicleCatalog(VEHICLE_DATA).find((v) => v.id === 'kleinwagen')!;
  const car = createRaycastVehicle(world, { x: 0, y: 1.2, z: 0, yaw: 0 }, spec);
  const startErr = Math.abs(wrapAngle(yawTo({ x: 0, z: 0 }, target) - 0));
  let yaw = 0;
  for (let i = 0; i < seconds / DT; i++) {
    const t = car.body.translation();
    const r = car.body.rotation();
    yaw = 2 * Math.atan2(r.y, r.w);
    const cmd = steerToward({ x: t.x, z: t.z }, yaw, target, car.speedKmh(), 40);
    car.step({ throttle: cmd.throttle, brake: cmd.brake, steer: cmd.steer, handbrake: false }, DT);
    world.step();
  }
  const t = car.body.translation();
  const r = car.body.rotation();
  const endYaw = 2 * Math.atan2(r.y, r.w);
  const endErr = Math.abs(wrapAngle(yawTo({ x: t.x, z: t.z }, target) - endYaw));
  return { startErr, endErr, endYaw, end: { x: t.x, z: t.z } };
}

describe('Streifen: Lenkung im Fahrzeug', () => {
  it('lenkt nach rechts zu einem Ziel rechts vorn (Lenkvorzeichen)', async () => {
    // Bei yaw = 0 zeigt rechts auf -x. Ziel vorn rechts: x < 0, z > 0.
    const target = { x: -40, z: 40 };
    const result = await drive(target, 4);
    // Rechts lenken heißt yaw abnehmen. Die Lenkung muss das Auto dorthin drehen.
    expect(result.endYaw).toBeLessThan(-0.3);
    expect(result.endErr).toBeLessThan(result.startErr);
  }, 30000);

  it('lenkt nach links zu einem Ziel links vorn', async () => {
    const target = { x: 40, z: 40 };
    const result = await drive(target, 4);
    expect(result.endYaw).toBeGreaterThan(0.3);
    expect(result.endErr).toBeLessThan(result.startErr);
  }, 30000);
});
