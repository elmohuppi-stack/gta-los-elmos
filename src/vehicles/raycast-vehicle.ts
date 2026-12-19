import { RAPIER } from '../physics/rapier';
import type { DriveInput } from '../engine/input';
import type { Spawn, VehicleDriver } from './driver';
import type { VehicleSpec } from './catalog';
import { clamp, horizontalSpeedKmh, spawnPosition, yawQuaternion } from './math';

/** Radradius in Metern. Die Federung misst vom Chassis aus, nicht vom Rad. */
const WHEEL_RADIUS = 0.35;
const SUSPENSION_REST = 0.4;
/** Rückwärtsgang: Anteil der Vorwärtskraft. */
const REVERSE_FACTOR = 0.5;

/**
 * Variante A: Rapiers Raycast-Fahrzeugcontroller.
 * Räder sind Strahlen mit Federung. Hinterachse treibt an, Vorderachse lenkt.
 * Die Maße kommen aus dem Katalog (`data/vehicles.json`), damit jedes Auto anders fährt.
 */
export function createRaycastVehicle(
  world: RAPIER.World,
  spawn: Spawn,
  spec: VehicleSpec,
): VehicleDriver {
  const { hx, hy, hz } = spec.chassis;
  // Die Anbindung der Räder liegt 0.3 m über dem Chassis-Boden. So sitzt das Auto mit
  // jeder Höhe gleich auf dem Boden. Bei hy = 0.4 ergibt das die Werte aus dem Spike.
  const connectionY = -hy + 0.3;

  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawn.x, spawn.y, spawn.z)
      .setRotation(yawQuaternion(spawn.yaw))
      .setCcdEnabled(true)
      .setAngularDamping(0.5),
  );
  const density = spec.mass / (8 * hx * hy * hz);
  world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setDensity(density), body);

  // Radposition relativ zum Chassis-Mittelpunkt. Vorne ist +z.
  const wheels = [
    { x: -spec.wheelTrack, z: spec.wheelBase, front: true },
    { x: spec.wheelTrack, z: spec.wheelBase, front: true },
    { x: -spec.wheelTrack, z: -spec.wheelBase, front: false },
    { x: spec.wheelTrack, z: -spec.wheelBase, front: false },
  ] as const;

  const ctrl = world.createVehicleController(body);
  wheels.forEach((w, i) => {
    ctrl.addWheel(
      { x: w.x, y: connectionY, z: w.z },
      { x: 0, y: -1, z: 0 },
      { x: -1, y: 0, z: 0 },
      SUSPENSION_REST,
      WHEEL_RADIUS,
    );
    ctrl.setWheelSuspensionStiffness(i, spec.suspensionStiffness);
    ctrl.setWheelFrictionSlip(i, spec.frictionSlip);
  });

  const vmax = spec.maxSpeedKmh / 3.6;

  return {
    variant: 'raycast',
    body,
    step(input: DriveInput, dt: number) {
      const speed = Math.abs(ctrl.currentVehicleSpeed());
      // Motorkraft nimmt zur Höchstgeschwindigkeit hin ab. Das ist eine Begrenzung, kein Motormodell.
      const drive = clamp(1 - speed / vmax, 0, 1);
      // Bremse im Stand ist Rückwärtsfahren: Wer steht und S hält, fährt langsam zurück.
      const forwardKmh = ctrl.currentVehicleSpeed() * 3.6;
      const reversing = input.throttle <= 0 && input.brake > 0 && forwardKmh < 2;
      const engine = reversing
        ? -clamp(input.brake, 0, 1) * spec.engineForcePerWheel * REVERSE_FACTOR
        : clamp(input.throttle, 0, 1) * spec.engineForcePerWheel * drive;
      const service = reversing ? 0 : clamp(input.brake, 0, 1) * spec.brakeForcePerWheel;

      wheels.forEach((w, i) => {
        ctrl.setWheelEngineForce(i, w.front ? 0 : engine);
        const handbrake = !w.front && input.handbrake ? spec.handbrakeForcePerWheel : 0;
        ctrl.setWheelBrake(i, service + handbrake);
        ctrl.setWheelSteering(i, w.front ? -clamp(input.steer, -1, 1) * spec.maxSteerRad : 0);
      });

      ctrl.updateVehicle(dt);
    },
    speedKmh() {
      return horizontalSpeedKmh(body.linvel());
    },
    reset(s: Spawn) {
      body.setTranslation(spawnPosition(s), true);
      body.setRotation(yawQuaternion(s.yaw), true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    },
  };
}
