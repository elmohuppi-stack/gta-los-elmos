import type { Spawn } from './driver';

export interface Quat {
  x: number;
  y: number;
  z: number;
  w: number;
}

/** Drehung um die Hochachse (y). */
export function yawQuaternion(yaw: number): Quat {
  return { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
}

export function horizontalSpeedKmh(v: { x: number; z: number }): number {
  return Math.hypot(v.x, v.z) * 3.6;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function spawnPosition(spawn: Spawn): { x: number; y: number; z: number } {
  return { x: spawn.x, y: spawn.y, z: spawn.z };
}
