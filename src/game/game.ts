import { RAPIER, createPhysicsWorld } from '../physics/rapier';
import { addTrackColliders } from '../physics/track';
import { addCityColliders } from '../physics/city-colliders';
import type { DriveInput, KeyboardInput } from '../engine/input';
import { EventBus } from '../engine/events';
import type { VehicleDriver } from '../vehicles/driver';
import type { VehicleSpec } from '../vehicles/catalog';
import { createRaycastVehicle } from '../vehicles/raycast-vehicle';
import { createOnFoot, FOOT_HEIGHT, type OnFoot } from '../player/on-foot';
import { parkedCarSpots, streetSpotNearPlace, type GroundSpot } from '../world/city-spawns';
import type { CityLayout, Place } from '../world/city-layout';
import { seededRandom } from '../world/random';
import { clamp } from '../vehicles/math';
import type { Balance } from '../wanted/balance';
import type { MissionBalance, TheftMissionDef } from '../missions/definitions';
import { TheftMission, type MissionEvents } from '../missions/theft-mission';
import { Wallet, arrestPenalty } from '../economy/wallet';
import { WantedSystem, type WantedEvents } from '../wanted/wanted';
import { ArrestProgress, type ArrestEvents } from '../wanted/arrest';
import { PoliceSystem, type PoliceReport, type PoliceVehicle } from '../police/police-system';
import { patrolRoutes, type Point, type SteerCommand } from '../police/geometry';
import type { TextKey } from './texts';

/** Abstand, ab dem der Auftraggeber angesprochen werden kann (m). */
const MISSION_GIVER_DISTANCE = 5;

/** Die Eingabe, die das Spiel braucht. Tests können sie nachbauen, ohne Tastatur. */
export type GameInput = Pick<
  KeyboardInput,
  'snapshot' | 'footSnapshot' | 'consumeInteract' | 'consumeJump' | 'consumeReset'
>;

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
/** Höhe, auf der Fahrzeuge erzeugt werden. Die Federung setzt sie auf den Boden. */
const SPAWN_HEIGHT = 1.2;

const NEUTRAL: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: true };

/** Ein Fahrzeug in der Welt, mit seinem Katalogeintrag. */
export interface WorldVehicle {
  readonly spec: VehicleSpec;
  readonly driver: VehicleDriver;
}

export type Mode = 'foot' | 'car';

export interface GameOptions {
  catalog: readonly VehicleSpec[];
  layout: CityLayout;
  balance: Balance;
  missions: MissionBalance;
  seed?: number;
}

/** Was der Konstruktor braucht. Die Welt baut `Game.create`. */
interface GameParts {
  world: RAPIER.World;
  player: OnFoot;
  vehicles: WorldVehicle[];
  policeCars: WorldVehicle[];
  balance: Balance;
  rng: () => number;
  missionDef: TheftMissionDef;
  missionVehicle: WorldVehicle;
  giverSpot: GroundSpot;
  deliverySpot: GroundSpot;
}

/**
 * Spielzustand: Spielfigur, Fahrzeuge, Fahndung und die Regeln für Ein- und Aussteigen.
 * Die Physik läuft in `tick` mit einem festen Schritt (CLAUDE.md, Regel 4). Die Systeme
 * melden sich über Ereignisbusse (`wantedBus`, `arrestBus`), Anzeige und Spiel hören zu.
 */
export class Game {
  readonly world: RAPIER.World;
  readonly player: OnFoot;
  mode: Mode = 'foot';
  current: WorldVehicle | undefined;
  readonly vehicles: WorldVehicle[];
  /** Streifenautos. Sie fahren nur über das Streifensystem und sind nicht betretbar. */
  readonly policeCars: WorldVehicle[];
  readonly wantedBus = new EventBus<WantedEvents>();
  readonly arrestBus = new EventBus<ArrestEvents>();
  readonly wanted: WantedSystem;
  readonly arrest: ArrestProgress;
  /** Letzter Bericht der Streifen (Sicht, Abstand). Für Anzeige und Tests. */
  report: PoliceReport = { sighted: false, sightedSeconds: 0, nearestM: undefined };

  /** Auftrag und Geld. Der Auftrag hängt an `missionBus`, das Geld an `wallet`. */
  readonly missionBus = new EventBus<MissionEvents>();
  readonly mission: TheftMission;
  readonly wallet: Wallet;
  /** Das Auto, das der Auftrag stehlen lässt. Es ist eines der Startautos. */
  readonly missionVehicle: WorldVehicle;
  /** Stelle, an der man den Auftrag annimmt, auf der Straße. */
  readonly giverSpot: GroundSpot;
  /** Stelle, an die das Auto gebracht wird, auf der Straße. */
  readonly deliverySpot: GroundSpot;
  /** Abzug der letzten Festnahme in $. Die Anzeige liest ihn direkt nach dem Ereignis. */
  lastArrestPenalty = 0;

  private readonly police: PoliceSystem;
  /** Die Balance des Spiels, auch für die Entwicklungswerkzeuge. */
  readonly balance: Balance;
  private readonly rng: () => number;
  private prevX: number;
  private prevZ: number;
  private velocity = { x: 0, z: 0 };

  private constructor(parts: GameParts) {
    const { world, player, vehicles, policeCars, balance, rng } = parts;
    this.world = world;
    this.player = player;
    this.vehicles = vehicles;
    this.policeCars = policeCars;
    this.balance = balance;
    this.rng = rng;
    this.wanted = new WantedSystem(balance.wanted, this.wantedBus);
    this.arrest = new ArrestProgress(balance.arrest, this.arrestBus);
    this.police = new PoliceSystem(
      policeCars.map((c) => policeAdapter(c.driver)),
      patrolRoutes(),
      balance.police,
    );
    this.mission = new TheftMission(parts.missionDef, this.missionBus);
    this.missionVehicle = parts.missionVehicle;
    this.giverSpot = parts.giverSpot;
    this.deliverySpot = parts.deliverySpot;
    this.wallet = new Wallet(balance.economy.startMoney);
    this.prevX = player.position().x;
    this.prevZ = player.position().z;
    this.arrestBus.on('player:arrested', () => this.handleArrest());
    this.missionBus.on('mission:completed', ({ reward }) => this.wallet.add(reward));
  }

  /** Baut die Welt: Boden, Stadt, Spielfigur, Startautos, parkende Autos und Streifen. */
  static async create(options: GameOptions): Promise<Game> {
    const { catalog, layout, balance, missions } = options;
    const seed = options.seed ?? 1;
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
    for (const spot of parkedCarSpots(rng, PARKED_PROBABILITY, avoid)) {
      const spec = catalog[Math.floor(rng() * catalog.length)];
      vehicles.push(spawnVehicle(world, spec, spot));
    }

    // Streifenautos: das Katalogauto aus balance.json, in Polizeifarbe.
    const policeBase = byId.get(balance.police.vehicleId);
    if (!policeBase) throw new Error(`police.vehicleId „${balance.police.vehicleId}“ fehlt im Katalog.`);
    const policeSpec: VehicleSpec = { ...policeBase, id: 'polizei', color: balance.police.color };
    const policeCars: WorldVehicle[] = [];
    for (let i = 0; i < balance.police.patrolCount; i++) {
      policeCars.push(spawnVehicle(world, policeSpec, { x: 0, z: 0, yaw: 0 }));
    }

    // Auftrag: Auftraggeber und Lieferstelle sind der erste Ort der genannten Art.
    const missionDef = missions.theft;
    const missionVehicle = vehicles.find((v) => v.spec.id === missionDef.targetVehicleId);
    if (!missionVehicle) throw new Error(`Zielauto „${missionDef.targetVehicleId}“ fehlt in der Welt.`);
    const giverSpot = streetSpotNearPlace(findPlace(layout.places, missionDef.giverKind));
    const deliverySpot = streetSpotNearPlace(findPlace(layout.places, missionDef.deliveryKind));

    return new Game({
      world,
      player,
      vehicles,
      policeCars,
      balance,
      rng,
      missionDef,
      missionVehicle,
      giverSpot,
      deliverySpot,
    });
  }

  /** Ein Simulationsschritt: Eingabe verarbeiten, Fahrzeuge und Figur bewegen, Streifen und Fahndung, Physik. */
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

    this.updatePolice(dt);
    this.updateMission();
    this.world.step();
    this.trackVelocity(dt);
  }

  /** Streifen, Fahndung und Festnahme für diesen Schritt. */
  private updatePolice(dt: number): void {
    const p = this.player.position();
    const inCar = this.mode === 'car' && this.current !== undefined;
    const body = inCar ? this.current!.driver.body : undefined;
    const pos = inCar ? body!.translation() : p;
    const yaw = inCar ? yawOf(body!.rotation()) : this.player.yaw;
    const speed = inCar ? this.current!.driver.speedKmh() : 0;

    const view = { x: pos.x, z: pos.z, vx: this.velocity.x, vz: this.velocity.z, yaw };
    this.report = this.police.update(dt, view, this.wanted.stars, (a, b) => this.lineOfSightClear(a, b));

    this.wanted.update(dt, { sighted: this.report.sighted, hidden: false });

    if (inCar && speed > this.balance.wanted.speedingThresholdKmh) {
      this.wanted.report({ kind: 'speeding', speedKmh: speed, sightedSeconds: this.report.sightedSeconds });
    }
    if (inCar && speed > this.balance.wanted.policeCollisionMinKmh && this.report.nearestM !== undefined && this.report.nearestM < 3.5) {
      this.wanted.report({ kind: 'police-collision', speedKmh: speed });
    }

    this.arrest.update(dt, {
      inVehicle: inCar,
      speedKmh: speed,
      nearestPoliceM: this.report.nearestM,
      policeSights: this.report.sighted,
    });
  }

  /** Sichtlinie in der Ebene: frei, wenn zwischen den Augen kein Gebäude und kein Hindernis steht. */
  private lineOfSightClear(a: Point, b: Point): boolean {
    const eyeA = { x: a.x, y: 1.8, z: a.z };
    const eyeB = { x: b.x, y: 1.3, z: b.z };
    const dx = eyeB.x - eyeA.x;
    const dy = eyeB.y - eyeA.y;
    const dz = eyeB.z - eyeA.z;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return true;
    const ray = new RAPIER.Ray(eyeA, { x: dx / len, y: dy / len, z: dz / len });
    // Der Spieler selbst zählt nicht als Hindernis.
    const hit = this.world.castRay(ray, len, true, undefined, undefined, undefined, this.player.body);
    return hit === null;
  }

  /** Festnahme: Bargeld-Abzug, Auftrag fehlgeschlagen, Fahndung weg, Neustart am Startpunkt. */
  private handleArrest(): void {
    const { arrestPercent, arrestMinimum } = this.balance.economy;
    const penalty = arrestPenalty(this.wallet.money, arrestPercent, arrestMinimum);
    this.lastArrestPenalty = this.wallet.deduct(penalty);
    this.mission.failByArrest();
    this.wanted.clear();
    this.arrest.reset();
    this.teleportTo(PLAYER_START);
  }

  /** Auftrag: Lieferphase prüfen. Das Zielauto zählt, auch wenn der Spieler aussteigt. */
  private updateMission(): void {
    if (this.mission.stage !== 'deliver') return;
    const t = this.missionVehicle.driver.body.translation();
    const d = Math.hypot(t.x - this.deliverySpot.x, t.z - this.deliverySpot.z);
    this.mission.update(d, this.missionVehicle.driver.speedKmh());
  }

  /** Abstand des Spielers zu einem Punkt auf dem Boden, in m. */
  private distanceFromPlayer(p: { x: number; z: number }): number {
    const t = this.player.position();
    return Math.hypot(p.x - t.x, p.z - t.z);
  }

  /** Was der Auftrag gerade verlangt, als Textschlüssel mit Abstand. undefined: nichts anzuzeigen. */
  missionObjective(): { key: TextKey; vars: Record<string, string | number> } | undefined {
    const m = this.mission;
    const meters = (d: number) => Math.round(d);
    switch (m.stage) {
      case 'offer':
        return { key: 'mission.offer', vars: { distance: meters(this.distanceFromPlayer(this.giverSpot)) } };
      case 'steal':
        return { key: 'mission.steal', vars: { distance: meters(this.distanceFromPlayer(this.missionPosition())) } };
      case 'deliver': {
        const t = this.missionVehicle.driver.body.translation();
        const d = Math.hypot(t.x - this.deliverySpot.x, t.z - this.deliverySpot.z);
        return { key: 'mission.deliver', vars: { distance: meters(d) } };
      }
      case 'done':
        return { key: 'mission.done', vars: { reward: m.def.rewardDollar } };
      case 'failed':
        return { key: 'mission.failed', vars: {} };
    }
  }

  /** Wohin der Auftrag den Spieler gerade schickt, für die Markierung in der Welt. */
  missionMarker(): { x: number; z: number } | undefined {
    switch (this.mission.stage) {
      case 'offer':
        return { x: this.giverSpot.x, z: this.giverSpot.z };
      case 'steal':
        return this.missionPosition();
      case 'deliver':
        return { x: this.deliverySpot.x, z: this.deliverySpot.z };
      default:
        return undefined;
    }
  }

  private missionPosition(): { x: number; z: number } {
    const t = this.missionVehicle.driver.body.translation();
    return { x: t.x, z: t.z };
  }

  /** Der Spieler steht nah genug beim Auftraggeber, um den Auftrag anzunehmen. */
  private nearGiver(): boolean {
    return this.mission.stage === 'offer' && this.distanceFromPlayer(this.giverSpot) <= MISSION_GIVER_DISTANCE;
  }

  private trackVelocity(dt: number): void {
    const p = this.player.position();
    const inCar = this.mode === 'car' && this.current !== undefined;
    const pos = inCar ? this.current!.driver.body.translation() : p;
    if (dt > 0) {
      this.velocity = { x: (pos.x - this.prevX) / dt, z: (pos.z - this.prevZ) / dt };
    }
    this.prevX = pos.x;
    this.prevZ = pos.z;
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
    if (this.mode === 'foot') {
      if (this.nearGiver()) return 'hint.acceptMission';
      return this.nearestVehicle() ? 'hint.enter' : undefined;
    }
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
      if (this.nearGiver()) {
        this.mission.accept();
        return;
      }
      const v = this.nearestVehicle();
      if (!v) return;
      this.current = v;
      this.mode = 'car';
      this.player.setActive(false);
      this.commitTheft();
      this.mission.enteredVehicle(v === this.missionVehicle);
      return;
    }
    if (!this.current || this.speedKmh() >= EXIT_MAX_SPEED_KMH) return;
    const exit = exitPoint(this.current.driver.body);
    this.player.setActive(true);
    this.player.place(exit.x, exit.y, exit.z, exit.yaw);
    this.mode = 'foot';
    this.current = undefined;
  }

  /**
   * Einsteigen in ein fremdes Auto ist Diebstahl. Bemerkt wird er, wenn eine Streife den Spieler
   * gerade sieht, sonst mit der Alarm-Chance aus balance.json.
   */
  private commitTheft(): void {
    const noticed = this.report.sighted || this.rng() < this.balance.wanted.theftAlarmChance;
    this.wanted.report({ kind: 'theft', noticed });
  }

  /** R: das Auto, in dem man sitzt, aufrichten. Es bleibt an seiner Stelle und dreht nur gerade. */
  private resetCurrent(): void {
    if (this.mode !== 'car' || !this.current) return;
    const body = this.current.driver.body;
    const t = body.translation();
    this.current.driver.reset({ x: t.x, y: t.y + 1.5, z: t.z, yaw: yawOf(body.rotation()) });
  }
}

/** Erzeugt ein Fahrzeug am gegebenen Ort. */
function spawnVehicle(world: RAPIER.World, spec: VehicleSpec, spot: GroundSpot): WorldVehicle {
  const driver = createRaycastVehicle(world, { x: spot.x, y: SPAWN_HEIGHT, z: spot.z, yaw: spot.yaw }, spec);
  return { spec, driver };
}

/** Macht aus einem Fahrzeug-Treiber das, was das Streifensystem braucht. */
function policeAdapter(driver: VehicleDriver): PoliceVehicle {
  return {
    position() {
      const t = driver.body.translation();
      return { x: t.x, z: t.z };
    },
    yaw() {
      return yawOf(driver.body.rotation());
    },
    speedKmh() {
      return driver.speedKmh();
    },
    drive(cmd: SteerCommand, dt: number) {
      driver.step({ throttle: cmd.throttle, brake: cmd.brake, steer: cmd.steer, handbrake: false }, dt);
    },
    teleport(spot) {
      driver.reset({ x: spot.x, y: SPAWN_HEIGHT, z: spot.z, yaw: spot.yaw });
    },
  };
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

/** Erster Ort der genannten Art. Fehlt er, ist die Stadt für den Auftrag nicht gebaut. */
function findPlace(places: readonly Place[], kind: string): Place {
  const place = places.find((p) => p.kind === kind);
  if (!place) throw new Error(`Die Stadt hat keinen Ort der Art „${kind}“ für den Auftrag.`);
  return place;
}
