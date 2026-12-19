/**
 * Geometrie der Streifen: Routen, Lenkung und Sicht. Reine Mathematik in Metern, ohne Physik
 * und ohne Rendering, damit sie in Node testbar ist.
 */

import { CITY_BLOCKS, CITY_SIZE, PITCH } from '../world/city-grid';
import { cellToMeters } from '../world/city-dimensions';

export interface Point {
  x: number;
  z: number;
}

/** Zwei Routen: der äußere Ring am Stadtrand und ein innerer Ring um die Mitte. */
export function patrolRoutes(): Point[][] {
  // Straßenmitten liegen bei k * PITCH + 0.5 (Feldkoordinaten).
  const outer = [0.5, CITY_SIZE - 0.5];
  const inner = [PITCH + 0.5, (CITY_BLOCKS - 1) * PITCH + 0.5];
  const ring = (a: number, b: number): Point[] =>
    [
      [a, a],
      [b, a],
      [b, b],
      [a, b],
    ].map(([cx, cy]) => cellToMeters(cx, cy));
  return [ring(outer[0], outer[1]), ring(inner[0], inner[1])];
}

/** Verteilt Punkte entlang einer geschlossenen Route, etwa alle `stepM` Meter. */
export function densify(route: readonly Point[], stepM: number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < route.length; i++) {
    const a = route[i];
    const b = route[(i + 1) % route.length];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.max(1, Math.round(len / stepM));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    }
  }
  return out;
}

/** Winkel auf den Bereich (-π, π] bringen. */
export function wrapAngle(a: number): number {
  let x = a % (2 * Math.PI);
  if (x <= -Math.PI) x += 2 * Math.PI;
  if (x > Math.PI) x -= 2 * Math.PI;
  return x;
}

/** Blickrichtung (yaw) zu einem Punkt. yaw = 0 bedeutet +z, siehe `vehicles/math.ts`. */
export function yawTo(from: Point, to: Point): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

/** Vorwärtsvektor zu einer Blickrichtung. */
export function forward(yaw: number): Point {
  return { x: Math.sin(yaw), z: Math.cos(yaw) };
}

/**
 * Liegt `to` im Sichtkegel von `from`? Der Kegel hat den Öffnungswinkel `coneDeg` und reicht
 * `distanceM` weit. Die Sichtlinie (Hindernisse) prüft der Aufrufer.
 */
export function inSightCone(
  from: Point & { yaw: number },
  to: Point,
  distanceM: number,
  coneDeg: number,
): boolean {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const dist = Math.hypot(dx, dz);
  if (dist > distanceM) return false;
  if (dist < 1e-6) return true;
  const f = forward(from.yaw);
  const cos = (f.x * dx + f.z * dz) / dist;
  return cos >= Math.cos((coneDeg * Math.PI) / 360);
}

/** Lenkung und Gas, um zu einem Ziel zu fahren. Wie `DriveInput` in `engine/input.ts`. */
export interface SteerCommand {
  throttle: number;
  brake: number;
  steer: number;
}

/**
 * Einfache Verfolgung: lenkt zum Ziel und hält die gewünschte Geschwindigkeit.
 * Enge Kurven werden langsamer gefahren, damit das Auto nicht über die Straße hinausschießt.
 */
export function steerToward(
  pos: Point,
  yaw: number,
  target: Point,
  speedKmh: number,
  desiredKmh: number,
): SteerCommand {
  const err = wrapAngle(yawTo(pos, target) - yaw);
  // Die Lenkung ist invertiert: Ein Ziel links (err > 0) braucht eine Lenkung nach links.
  // Vorzeichen per Simulation in tests/police/steering.test.ts geprüft.
  const steer = Math.max(-1, Math.min(1, -err * 1.6));
  const sharp = Math.abs(err) > 0.9;
  const over = speedKmh - desiredKmh;
  return {
    throttle: over < 0 ? (sharp ? 0.4 : 1) : 0,
    brake: over > 10 ? 0.6 : 0,
    steer,
  };
}

/**
 * Wählt einen Startpunkt für eine Streife: zwischen `minM` und `maxM` vom Spieler entfernt
 * und außerhalb seines Blickfeldes (Sichtkegel 120 Grad). Die Kandidaten werden der Reihe
 * nach geprüft, der erste passende gewinnt. Gibt undefined, wenn keiner passt.
 */
export function pickSpawnSpot(
  candidates: readonly Point[],
  player: Point & { yaw: number },
  minM: number,
  maxM: number,
): Point | undefined {
  const viewCone = 120;
  for (const c of candidates) {
    const d = Math.hypot(c.x - player.x, c.z - player.z);
    if (d < minM || d > maxM) continue;
    // Außerhalb des Blickfelds des Spielers: Winkel zur Blickrichtung größer als der halbe Kegel.
    if (inSightCone(player, c, Infinity, viewCone)) continue;
    return c;
  }
  return undefined;
}
