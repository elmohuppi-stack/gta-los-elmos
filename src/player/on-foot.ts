import { RAPIER } from '../physics/rapier';
import type { FootInput } from '../engine/input';
import { clamp } from '../vehicles/math';

/** Kapsel der Spielfigur: Gesamthöhe 1.7 m, Radius 0.35 m. Der Mittelpunkt liegt in der Mitte. */
const CAPSULE_HALF_HEIGHT = 0.5;
const CAPSULE_RADIUS = 0.35;
/** Abstand des Mittelpunkts zum Boden, wenn die Figur steht. */
export const FOOT_HEIGHT = CAPSULE_HALF_HEIGHT + CAPSULE_RADIUS;

const WALK_SPEED = 2.5;
const RUN_SPEED = 6;
const JUMP_SPEED = 4.5;
const GRAVITY = 9.81;
const MAX_FALL_SPEED = 30;

export interface OnFoot {
  readonly body: RAPIER.RigidBody;
  readonly collider: RAPIER.Collider;
  /** Blickrichtung um die Hochachse. yaw = 0 bedeutet +z. */
  yaw: number;
  /** Blickwinkel nach oben (positiv) und unten (negativ), in rad. */
  pitch: number;
  /** Vertikale Geschwindigkeit in m/s, ohne Bodenkontakt. */
  verticalSpeed: number;
  grounded: boolean;
  /** Bewegt die Figur um einen Schritt. Vor world.step() aufrufen. */
  step(input: FootInput, jump: boolean, dt: number): void;
  /** Setzt Position und Blickrichtung. y ist die Höhe des Mittelpunkts. */
  place(x: number, y: number, z: number, yaw: number): void;
  position(): { x: number; y: number; z: number };
  setActive(active: boolean): void;
}

/**
 * Spielfigur zu Fuß: kinematische Kapsel mit Rapiers Character Controller. Der Controller
 * schiebt sie an Wänden entlang, lässt sie kleine Stufen (Bordsteine) hinaufsteigen und
 * hält sie am Boden. Die Schwerkraft rechnet der Code selbst, damit Sprünge einfach bleiben.
 */
export function createOnFoot(world: RAPIER.World, x: number, y: number, z: number, yaw: number): OnFoot {
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z),
  );
  const collider = world.createCollider(
    RAPIER.ColliderDesc.capsule(CAPSULE_HALF_HEIGHT, CAPSULE_RADIUS),
    body,
  );

  const controller = world.createCharacterController(0.02);
  controller.setUp({ x: 0, y: 1, z: 0 });
  controller.setMaxSlopeClimbAngle((45 * Math.PI) / 180);
  controller.setMinSlopeSlideAngle((30 * Math.PI) / 180);
  // Stufen bis 0.2 m (Bordstein) steigt die Figur hinauf, wenn davor mindestens 0.2 m frei ist.
  controller.enableAutostep(0.2, 0.2, false);
  controller.enableSnapToGround(0.2);
  controller.setApplyImpulsesToDynamicBodies(false);

  const state: OnFoot = {
    body,
    collider,
    yaw,
    pitch: 0,
    verticalSpeed: 0,
    grounded: false,
    step(input, jump, dt) {
      if (!body.isEnabled()) return;
      // Blickrichtung für die Bewegung: vorne ist die Richtung, in die die Kamera schaut.
      const fx = Math.sin(state.yaw);
      const fz = Math.cos(state.yaw);
      const rx = -Math.cos(state.yaw);
      const rz = Math.sin(state.yaw);

      const forward = clamp(input.forward, -1, 1);
      const strafe = clamp(input.strafe, -1, 1);
      const speed = input.run ? RUN_SPEED : WALK_SPEED;
      let dx = (fx * forward + rx * strafe) * speed * dt;
      let dz = (fz * forward + rz * strafe) * speed * dt;
      // Diagonal nicht schneller als geradeaus.
      const len = Math.hypot(forward, strafe);
      if (len > 1) {
        dx /= len;
        dz /= len;
      }

      if (state.grounded && jump) state.verticalSpeed = JUMP_SPEED;
      state.verticalSpeed = Math.max(-MAX_FALL_SPEED, state.verticalSpeed - GRAVITY * dt);
      const dy = state.verticalSpeed * dt;

      controller.computeColliderMovement(collider, { x: dx, y: dy, z: dz });
      const moved = controller.computedMovement();
      const pos = body.translation();
      body.setNextKinematicTranslation({
        x: pos.x + moved.x,
        y: pos.y + moved.y,
        z: pos.z + moved.z,
      });

      state.grounded = controller.computedGrounded();
      if (state.grounded && state.verticalSpeed < 0) state.verticalSpeed = 0;
    },
    place(px, py, pz, pyaw) {
      body.setTranslation({ x: px, y: py, z: pz }, true);
      body.setNextKinematicTranslation({ x: px, y: py, z: pz });
      state.yaw = pyaw;
      state.verticalSpeed = 0;
      state.grounded = false;
    },
    position() {
      return body.translation();
    },
    setActive(active) {
      body.setEnabled(active);
    },
  };
  return state;
}
