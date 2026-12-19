import { RAPIER, createPhysicsWorld } from '../physics/rapier';
import { addTrackColliders } from '../physics/track';
import { addCityColliders } from '../physics/city-colliders';
import type { DriveInput, KeyboardInput } from '../engine/input';

/** Die Eingabe, die das Spiel braucht. Tests können sie nachbauen, ohne Tastatur. */
export type GameInput = Pick<
  KeyboardInput,
  'snapshot' | 'footSnapshot' | 'consumeInteract' | 'consumeJump' | 'consumeReset'
>;
import type { VehicleDriver } from '../vehicles/driver';
import type { VehicleSpec } from '../vehicles/catalog';
import { createRaycastVehicle } from '../vehicles/raycast-vehicle';
import { createOnFoot, FOOT_HEIGHT, type OnFoot } from '../player/on-foot';
import type { CityLayout } from '../world/city-layout';
import { parkedCarSpots, type GroundSpot } from '../world/city-spawns';
import { seededRandom } from '../world/random';
import type { TextKey } from './texts';
import { clamp } from '../vehicles/math';

/** Startpunkt der Spielfigur: Straße ganz links am Rand der Stadt, Blick nach +z. */
export const PLAYER_START: GroundSpot = { x: -120, z: -100, yaw: 0 };
/** Abstand, ab dem man ein Auto betreten kann (Mitte zu Mitte, in m). */
export const ENTER_DISTANCE = 3;
/** Höchstgeschwindigkeit, bei der man aussteigt (km/h). */
export const EXIT_MAX_SPEED_KMH = 5;
/** Anteil der Straßenabschnitte mit parkendem Auto. */
const PARKED_PROBABILITY = 0.25;
/** Abstand, den Parkplätze zu den Startautos und zum Spieler halten. */
const CLEAR_RADIUS = 8;

const NEUTRAL: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: true };

/** Ein Fahrzeug in der Welt, mit seinem Katalogeintrag. */
export interface WorldVehicle {
  readonly spec: VehicleSpec;
  readonly driver: VehicleDriver;
}

export type Mode = 'foot' | 'car';

/**
 * Spielzustand: Spielfigur, Fahrzeuge und die Regeln für Ein- und Aussteigen.
 * Die Physik läuft in `tick` mit einem festen Schritt (CLAUDE.md, Regel 4).
 */
export class Game {
  mode: Mode = 'foot';
  current: WorldVehicle | undefined;
  readonly vehicles: WorldVehicle[];

  private constructor(
    readonly world: RAPIER.World,
    readonly player: OnFoot,
    vehicles: WorldVehicle[],
  ) {
    this.vehicles = vehicles;
  }

  /** Baut die Welt: Boden, Stadt, Spielfigur, drei Startautos und parkende Autos. */
  static async create(catalog: readonly VehicleSpec[], layout: CityLayout, seed = 1): Promise<Game> {
    const world = await createPhysicsWorld();
    addTrackColliders(world, { wall: false });
    addCityColliders(world, layout);

    const player = createOnFoot(world, PLAYER_START.x, FOOT_HEIGHT + 0.2, PLAYER_START.z, PLAYER_START.yaw);

    const byId = new Map(catalog.map((s) => [s.id, s]));
    const starters: { id: string; spot: GroundSpot }[] = [
      { id: 'kleinwagen', spot: { x: -116.5, z: -40, yaw: 0 } },
      { id: 'limousine', spot: { x: -20, z: -61.5, yaw: Math.PI / 2 } },
      { id: 'sportwagen', spot: { x: 56.5, z: 20, yaw: 0 } },
    ];
    const vehicles: WorldVehicle[] = [];
    for (const { id, spot } of starters) {
      const spec = byId.get(id);
      if (!spec) throw new Error(`Startauto „${id}“ fehlt in data/vehicles.json.`);
      vehicles.push(spawnVehicle(world, spec, spot));
    }

    // Parkende Autos: zufällige Fahrzeuge aus dem Katalog, mit festem Seed.
    const rng = seededRandom(seed);
    const avoid = [
      { x: PLAYER_START.x, z: PLAYER_START.z, radius: CLEAR_RADIUS },
      ...starters.map((s) => ({ ...s.spot, radius: CLEAR_RADIUS })),
    ];
    const spots = parkedCarSpots(rng, PARKED_PROBABILITY, avoid);
    for (const spot of spots) {
      const spec = catalog[Math.floor(rng() * catalog.length)];
      vehicles.push(spawnVehicle(world, spec, spot));
    }

    return new Game(world, player, vehicles);
  }

  /** Ein Simulationsschritt: Eingabe verarbeiten, Fahrzeuge und Figur bewegen, Physik rechnen. */
  tick(input: GameInput, dt: number): void {
    if (input.consumeInteract()) this.toggleVehicle();
    const jump = input.consumeJump();
    if (input.consumeReset()) this.resetCurrent();

    const drive = input.snapshot();
    if (this.mode === 'foot') {
      this.player.step(input.footSnapshot(), jump, dt);
      for (const v of this.vehicles) v.driver.step(NEUTRAL, dt);
    } else {
      for (const v of this.vehicles) {
        if (v === this.current) v.driver.step(drive, dt);
        else v.driver.step(NEUTRAL, dt);
      }
    }
    this.world.step();
  }

  /** Blickrichtung zu Fuß ändern, in Pixeln der Mausbewegung. Im Auto ohne Wirkung. */
  lookAround(dx: number, dy: number): void {
    if (this.mode !== 'foot') return;
    const sensitivity = 0.0025;
    this.player.yaw -= dx * sensitivity;
    this.player.pitch = clamp(this.player.pitch - dy * sensitivity, -0.5, 0.6);
  }

  /** Setzt die Spielfigur an einen Startpunkt, zu Fuß. Steigt aus einem Auto vorher aus. */
  teleportTo(spot: GroundSpot): void {
    this.player.setActive(true);
    this.player.place(spot.x, FOOT_HEIGHT + 0.3, spot.z, spot.yaw);
    this.mode = 'foot';
    this.current = undefined;
  }

  /** Was der Spieler gerade tun kann, als Textschlüssel. undefined heißt: nichts anzeigen. */
  hint(): TextKey | undefined {
    if (this.mode === 'foot') return this.nearestVehicle() ? 'hint.enter' : undefined;
    if (!this.current) return undefined;
    return this.speedKmh() < EXIT_MAX_SPEED_KMH ? 'hint.exit' : 'hint.exitTooFast';
  }

  /** Geschwindigkeit des Autos, in dem man sitzt, in km/h. 0 zu Fuß. */
  speedKmh(): number {
    return this.current ? this.current.driver.speedKmh() : 0;
  }

  private nearestVehicle(): WorldVehicle | undefined {
    const p = this.player.position();
    let best: WorldVehicle | undefined;
    let bestDist = ENTER_DISTANCE;
    for (const v of this.vehicles) {
      const t = v.driver.body.translation();
      const d = Math.hypot(t.x - p.x, t.z - p.z);
      if (d <= bestDist) {
        best = v;
        bestDist = d;
      }
    }
    return best;
  }

  private toggleVehicle(): void {
    if (this.mode === 'foot') {
      const v = this.nearestVehicle();
      if (!v) return;
      this.current = v;
      this.mode = 'car';
      this.player.setActive(false);
      return;
    }
    if (!this.current || this.speedKmh() >= EXIT_MAX_SPEED_KMH) return;
    const exit = exitPoint(this.current.driver.body);
    this.player.setActive(true);
    this.player.place(exit.x, exit.y, exit.z, exit.yaw);
    this.mode = 'foot';
    this.current = undefined;
  }

  /** R: das Auto, in dem man sitzt, aufrichten. Es bleibt an seiner Stelle und dreht nur gerade. */
  private resetCurrent(): void {
    if (this.mode !== 'car' || !this.current) return;
    const body = this.current.driver.body;
    const t = body.translation();
    this.current.driver.reset({ x: t.x, y: t.y + 1.5, z: t.z, yaw: yawOf(body.rotation()) });
  }
}

/** Erzeugt ein Fahrzeug am Startpunkt. */
function spawnVehicle(world: RAPIER.World, spec: VehicleSpec, spot: GroundSpot): WorldVehicle {
  const driver = createRaycastVehicle(world, { x: spot.x, y: 1.2, z: spot.z, yaw: spot.yaw }, spec);
  return { spec, driver };
}

/** Yaw eines Körpers, dessen Drehung nur um die Hochachse ist. */
function yawOf(q: { x: number; y: number; z: number; w: number }): number {
  return 2 * Math.atan2(q.y, q.w);
}

/** Ausstiegspunkt rechts neben dem Auto, auf Höhe des Bodens, mit Blick nach vorne. */
function exitPoint(body: RAPIER.RigidBody): { x: number; y: number; z: number; yaw: number } {
  const t = body.translation();
  const yaw = yawOf(body.rotation());
  const side = 2.2;
  return {
    x: t.x - Math.cos(yaw) * side,
    y: FOOT_HEIGHT + 0.3,
    z: t.z + Math.sin(yaw) * side,
    yaw,
  };
}
