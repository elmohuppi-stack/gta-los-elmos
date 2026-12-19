import { RAPIER } from '../physics/rapier';
import type { OnFoot } from '../player/on-foot';

/** Position der Kamera und Punkt, auf den sie schaut, in Metern. */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CameraPose {
  position: Vec3;
  target: Vec3;
}

/** Abstand der Kamera zum Blickpunkt, zu Fuß (m). */
const FOOT_DISTANCE = 4;
/** Abstand der Kamera zum Blickpunkt, im Auto (m). */
const CAR_DISTANCE = 9;
/** Höhe der Kamera über dem Auto (m). */
const CAR_HEIGHT = 2.5;
/** Abstand zur Wand, damit die Kamera nicht in der Oberfläche steht (m). */
const WALL_MARGIN = 0.3;

/**
 * Kamera zu Fuß: hinter der Figur, Blick nach Yaw und Pitch. Trifft der Blick auf eine
 * Wand, rückt die Kamera näher heran.
 */
export function footCameraPose(world: RAPIER.World, player: OnFoot): CameraPose {
  const p = player.position();
  const pivot = { x: p.x, y: p.y + 0.5, z: p.z };
  const cp = Math.cos(player.pitch);
  const dir = {
    x: Math.sin(player.yaw) * cp,
    y: Math.sin(player.pitch),
    z: Math.cos(player.yaw) * cp,
  };
  const wanted = { x: -dir.x, y: -dir.y, z: -dir.z };
  const dist = clipDistance(world, pivot, wanted, FOOT_DISTANCE, player.body);
  return {
    position: { x: pivot.x + wanted.x * dist, y: pivot.y + wanted.y * dist, z: pivot.z + wanted.z * dist },
    target: pivot,
  };
}

/**
 * Kamera im Auto: hinter dem Auto und etwas darüber, mit der Fahrzeugdrehung.
 * Das Auto selbst zählt nicht als Wand.
 */
export function carCameraPose(world: RAPIER.World, body: RAPIER.RigidBody): CameraPose {
  const t = body.translation();
  const r = body.rotation();
  const yaw = 2 * Math.atan2(r.y, r.w);
  // Hinten ist die Richtung entgegen der Fahrtrichtung (+z im Körper).
  const offset = { x: -Math.sin(yaw) * CAR_DISTANCE, y: CAR_HEIGHT, z: -Math.cos(yaw) * CAR_DISTANCE };
  const len = Math.hypot(offset.x, offset.y, offset.z);
  const dir = { x: offset.x / len, y: offset.y / len, z: offset.z / len };
  const pivot = { x: t.x, y: t.y + 1, z: t.z };
  const dist = clipDistance(world, pivot, dir, len, body);
  return {
    position: { x: pivot.x + dir.x * dist, y: pivot.y + dir.y * dist, z: pivot.z + dir.z * dist },
    target: pivot,
  };
}

/**
 * Länge, die der Strahl von `from` in Richtung `dir` frei ist, höchstens `maxDist`.
 * `dir` muss normiert sein. Der eigene Körper wird übersprungen.
 */
function clipDistance(
  world: RAPIER.World,
  from: Vec3,
  dir: Vec3,
  maxDist: number,
  own: RAPIER.RigidBody,
): number {
  const ray = new RAPIER.Ray(from, dir);
  const hit = world.castRay(ray, maxDist, true, undefined, undefined, undefined, own);
  if (!hit) return maxDist;
  return Math.max(0.5, hit.timeOfImpact - WALL_MARGIN);
}
