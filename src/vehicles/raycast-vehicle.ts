import { RAPIER } from '../physics/rapier';
import type { DriveInput } from '../engine/input';
import type { Spawn, VehicleDriver } from './driver';
import { CHASSIS, CHASSIS_DENSITY, type RaycastTuning } from './params';
import { clamp, horizontalSpeedKmh, spawnPosition, yawQuaternion } from './math';

/** Radposition relativ zum Chassis-Mittelpunkt. Vorne ist +z. */
const WHEELS = [
  { x: -0.75, z: 1.5, front: true },
  { x: 0.75, z: 1.5, front: true },
  { x: -0.75, z: -1.5, front: false },
  { x: 0.75, z: -1.5, front: false },
] as const;

const SUSPENSION_REST = 0.4;
const WHEEL_RADIUS = 0.35;
const CONNECTION_Y = -0.1;

/**
 * Variante A: Rapiers Raycast-Fahrzeugcontroller.
 * Räder sind Strahlen mit Federung. Hinterachse treibt an, Vorderachse lenkt.
 */
export function createRaycastVehicle(
  world: RAPIER.World,
  spawn: Spawn,
  t: RaycastTuning,
): VehicleDriver {
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawn.x, spawn.y, spawn.z)
      .setRotation(yawQuaternion(spawn.yaw))
      .setCcdEnabled(true)
      .setAngularDamping(0.5),
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(CHASSIS.hx, CHASSIS.hy, CHASSIS.hz).setDensity(CHASSIS_DENSITY),
    body,
  );

  const ctrl = world.createVehicleController(body);
  WHEELS.forEach((w, i) => {
    ctrl.addWheel(
      { x: w.x, y: CONNECTION_Y, z: w.z },
      { x: 0, y: -1, z: 0 },
      { x: -1, y: 0, z: 0 },
      SUSPENSION_REST,
      WHEEL_RADIUS,
    );
    ctrl.setWheelSuspensionStiffness(i, t.suspensionStiffness);
    ctrl.setWheelFrictionSlip(i, t.frictionSlip);
  });

  const vmax = t.maxSpeedKmh / 3.6;

  return {
    variant: 'raycast',
    body,
    step(input: DriveInput, dt: number) {
      const speed = Math.abs(ctrl.currentVehicleSpeed());
      // Motorkraft nimmt zur Höchstgeschwindigkeit hin ab. Das ist eine Begrenzung, kein Motormodell.
      const drive = clamp(1 - speed / vmax, 0, 1);
      const engine = clamp(input.throttle, 0, 1) * t.engineForcePerWheel * drive;
      const service = clamp(input.brake, 0, 1) * t.brakeForcePerWheel;

      WHEELS.forEach((w, i) => {
        ctrl.setWheelEngineForce(i, w.front ? 0 : engine);
        const handbrake = !w.front && input.handbrake ? t.handbrakeForcePerWheel : 0;
        ctrl.setWheelBrake(i, service + handbrake);
        ctrl.setWheelSteering(i, w.front ? clamp(input.steer, -1, 1) * t.maxSteerRad : 0);
      });

      ctrl.updateVehicle(dt);
    },
    speedKmh() {
      const v = body.linvel();
      return horizontalSpeedKmh(v);
    },
    reset(s: Spawn) {
      body.setTranslation(spawnPosition(s), true);
      body.setRotation(yawQuaternion(s.yaw), true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    },
  };
}
