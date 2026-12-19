import { RAPIER } from '../physics/rapier';
import type { DriveInput } from '../engine/input';
import type { Spawn, VehicleDriver } from './driver';
import { CHASSIS, CHASSIS_DENSITY, type ArcadeTuning } from './params';
import { clamp, horizontalSpeedKmh, spawnPosition, yawQuaternion } from './math';

/**
 * Variante B: eigenes Arcade-Modell.
 * Rapier übernimmt nur Kollisionen. Richtung, Beschleunigung und Lenkung rechnet der Code.
 * Drehung nur um die Hochachse, Rückwärtsfahren ist im Spike nicht umgesetzt.
 */
export function createArcadeVehicle(
  world: RAPIER.World,
  spawn: Spawn,
  t: ArcadeTuning,
): VehicleDriver {
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawn.x, spawn.y, spawn.z)
      .setRotation(yawQuaternion(spawn.yaw))
      .setCcdEnabled(true),
  );
  body.setEnabledRotations(false, true, false, true);
  // Reibung am Boden ausschalten (Min-Regel mit 0). Sonst bremst die Bodenreibung das Modell,
  // das seine Beschleunigung selbst berechnet. Das ist eine bewusste Abweichung von der Physik.
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(CHASSIS.hx, CHASSIS.hy, CHASSIS.hz)
      .setDensity(CHASSIS_DENSITY)
      .setFriction(0)
      .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min),
    body,
  );

  let yaw = spawn.yaw;
  const vmax = t.maxSpeedKmh / 3.6;

  return {
    variant: 'arcade',
    body,
    step(input: DriveInput, dt: number) {
      const v = body.linvel();
      const headingX = Math.sin(yaw);
      const headingZ = Math.cos(yaw);
      // Vorwärtsgeschwindigkeit aus der echten Geschwindigkeit, damit Kollisionen wirken.
      let fwd = v.x * headingX + v.z * headingZ;

      // Lenkung: Drehrate hängt von der Geschwindigkeit ab, damit das Auto im Stand nicht kreiselt.
      const speedFactor = clamp(Math.abs(fwd) / 10, 0, 1);
      const direction = fwd < 0 ? -1 : 1;
      yaw -= clamp(input.steer, -1, 1) * t.maxYawRateRad * speedFactor * direction * dt;

      // Längsbewegung. Rückwärtsfahren ist nicht umgesetzt: Gas bei Rückwärtsfahrt bremst erst bis zum Stillstand.
      const sign = Math.sign(fwd);
      if (input.handbrake || input.brake > 0) {
        const decel = input.handbrake ? t.brakeMps2 * 1.5 : t.brakeMps2;
        fwd -= sign * Math.min(Math.abs(fwd), decel * dt);
      } else if (input.throttle > 0) {
        if (fwd < 0) {
          fwd = Math.min(0, fwd + t.brakeMps2 * dt);
        } else {
          fwd += input.throttle * t.accelMps2 * Math.max(0, 1 - fwd / vmax) * dt;
        }
      } else {
        fwd -= sign * Math.min(Math.abs(fwd), t.coastDecelMps2 * dt);
      }

      const hx = Math.sin(yaw);
      const hz = Math.cos(yaw);
      body.setRotation(yawQuaternion(yaw), true);
      body.setLinvel({ x: hx * fwd, y: v.y, z: hz * fwd }, true);
    },
    speedKmh() {
      return horizontalSpeedKmh(body.linvel());
    },
    reset(s: Spawn) {
      yaw = s.yaw;
      body.setTranslation(spawnPosition(s), true);
      body.setRotation(yawQuaternion(s.yaw), true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    },
  };
}
