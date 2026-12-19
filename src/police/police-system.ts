import type { PoliceBalance } from '../wanted/balance';
import { PoliceOfficer, type OfficerContext } from './officer';
import {
  densify,
  inSightCone,
  pickSpawnSpot,
  steerToward,
  yawTo,
  type Point,
  type SteerCommand,
} from './geometry';

/** Was das System von einem Streifenauto braucht. Die Physik liefert es (`game.ts`). */
export interface PoliceVehicle {
  position(): Point;
  yaw(): number;
  speedKmh(): number;
  drive(cmd: SteerCommand, dt: number): void;
  teleport(spot: Point & { yaw: number }): void;
}

/** Was das System vom Spieler wissen muss, in der Ebene. */
export interface PlayerView extends Point {
  vx: number;
  vz: number;
  yaw: number;
}

/** Prüft, ob die Sichtlinie zwischen zwei Punkten in der Ebene frei ist. */
export type LineOfSight = (from: Point, to: Point) => boolean;

export interface PoliceReport {
  /** Mindestens eine Streife sieht den Spieler. */
  sighted: boolean;
  /** Wie lange der Spieler schon ununterbrochen gesehen wird, in s. */
  sightedSeconds: number;
  /** Abstand zur nächsten Streife in m, oder undefined ohne Streifen. */
  nearestM: number | undefined;
}

interface Unit {
  readonly vehicle: PoliceVehicle;
  readonly officer: PoliceOfficer;
  /** Sekunden, die das Auto steht, obwohl es fahren will. */
  stuckS: number;
  /** Sekunden, die es noch rückwärts fährt, um sich zu befreien. */
  reverseS: number;
  /** Rückwärtsversuche seit der letzten freien Fahrt. Bleibt es nach einem stehen, setzt es die Streife um. */
  failedReverses: number;
}

/** Abstand der Spawnpunkte auf den Routen, in m. */
const SPAWN_STEP_M = 20;
/** Ab dieser Geschwindigkeit gilt eine Streife als stehend (km/h). */
const STUCK_SPEED_KMH = 2;
/** So lange darf eine Streife stehen, bevor sie rückwärts fährt (s). */
const STUCK_TIME_S = 1.5;
/** Wie lange sie rückwärts fährt (s). */
const REVERSE_TIME_S = 1.2;
/** Ab dieser Geschwindigkeit gilt die Streife als frei (km/h). */
const RESET_SPEED_KMH = 10;
/** Nach so vielen erfolglosen Rückwärtsversuchen wird die Streife auf die Route gesetzt. */
const MAX_FAILED_REVERSES = 2;

/**
 * Alle Streifen: Routen, Sicht, Zuteilung der Verfolger und Lenkung.
 * Die Sicht wird im Takt `sightIntervalS` geprüft, nicht in jedem Schritt (Plan Abschnitt 6.3).
 */
export class PoliceSystem {
  private readonly units: Unit[];
  private readonly spawnSpots: Point[];
  private sightClock = 0;
  private sighted = false;
  private sightedSeconds = 0;

  constructor(
    vehicles: readonly PoliceVehicle[],
    routes: readonly Point[][],
    private readonly balance: PoliceBalance,
  ) {
    this.spawnSpots = routes.flatMap((r) => densify(r, SPAWN_STEP_M));

    // Jede Streife startet auf ihrer Route, gleichmäßig verteilt, damit sie sich nicht stapeln.
    const count = vehicles.length;
    this.units = vehicles.map((vehicle, i) => {
      const r = i % routes.length;
      const route = routes[r];
      const slot = Math.floor(i / routes.length);
      const onRoute = Math.ceil((count - r) / routes.length);
      const index = Math.floor((slot * route.length) / Math.max(1, onRoute));
      const officer = new PoliceOfficer(route, balance.patrolKmh, balance.pursuitKmh);
      officer.routeIndex = index;
      const start = route[index];
      const next = route[(index + 1) % route.length];
      vehicle.teleport({ x: start.x, z: start.z, yaw: yawTo(start, next) });
      return { vehicle, officer, stuckS: 0, reverseS: 0, failedReverses: 0 };
    });
  }

  /** Setzt eine festsitzende Streife auf den nächsten Routenpunkt, Blick in Fahrtrichtung. */
  private placeOnRoute(u: Unit): void {
    const route = u.officer.route;
    const pos = u.vehicle.position();
    let best = 0;
    let bestD = Infinity;
    route.forEach((p, i) => {
      const d = Math.hypot(p.x - pos.x, p.z - pos.z);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    const spot = route[best];
    const next = route[(best + 1) % route.length];
    u.vehicle.teleport({ x: spot.x, z: spot.z, yaw: yawTo(spot, next) });
    u.stuckS = 0;
    u.reverseS = 0;
    u.failedReverses = 0;
  }

  /** Anzahl der Streifen, die gerade verfolgen oder suchen. */
  pursuerCount(): number {
    return this.units.filter((u) => u.officer.state === 'pursuit' || u.officer.state === 'search').length;
  }

  /** Alle Streifen einen Schritt weiterfahren. `stars` ist das aktuelle Fahndungslevel. */
  update(dt: number, player: PlayerView, stars: number, lineOfSight: LineOfSight): PoliceReport {
    this.updateSight(dt, player, lineOfSight);
    this.assignPursuers(player, stars);

    let nearest: number | undefined;
    for (const u of this.units) {
      const pos = u.vehicle.position();
      const d = Math.hypot(pos.x - player.x, pos.z - player.z);
      nearest = nearest === undefined ? d : Math.min(nearest, d);

      const ctx: OfficerContext = {
        dt,
        player,
        wanted: stars > 0,
        sees: this.sighted && stars > 0,
        reachedM: this.balance.waypointReachedM,
        lookAheadS: this.balance.lookAheadS,
        searchS: this.balance.searchS,
      };
      const order = u.officer.decide(pos, ctx);
      const cmd = this.commandFor(u, pos, order, dt);
      u.vehicle.drive(cmd, dt);
    }

    return { sighted: this.sighted, sightedSeconds: this.sightedSeconds, nearestM: nearest };
  }

  /**
   * Lenkbefehl für eine Streife. Steht sie, obwohl sie fahren will (an einer Hauswand oder einem
   * Bordstein), fährt sie kurz rückwärts und lenkt gegen. Ohne das bliebe sie dort hängen.
   */
  private commandFor(u: Unit, pos: Point, order: { target: Point; desiredKmh: number }, dt: number): SteerCommand {
    const speed = u.vehicle.speedKmh();
    if (u.reverseS > 0) {
      u.reverseS -= dt;
      const cmd = steerToward(pos, u.vehicle.yaw(), order.target, speed, order.desiredKmh);
      return { throttle: 0, brake: 1, steer: -cmd.steer };
    }
    if (speed > RESET_SPEED_KMH) u.failedReverses = 0;
    if (order.desiredKmh > STUCK_SPEED_KMH && speed < STUCK_SPEED_KMH) {
      u.stuckS += dt;
      if (u.stuckS >= STUCK_TIME_S) {
        u.stuckS = 0;
        if (u.failedReverses >= MAX_FAILED_REVERSES) {
          // Auch Rückwärts kommt sie nicht frei (etwa in einer Gebäudeecke): zurück auf die Route.
          this.placeOnRoute(u);
          return steerToward(pos, u.vehicle.yaw(), order.target, 0, order.desiredKmh);
        }
        u.failedReverses += 1;
        u.reverseS = REVERSE_TIME_S;
      }
    } else {
      u.stuckS = 0;
    }
    return steerToward(pos, u.vehicle.yaw(), order.target, speed, order.desiredKmh);
  }

  /** Sichtprüfung im festen Takt: gesehen, wenn eine Streife im Kegel steht und die Sichtlinie frei ist. */
  private updateSight(dt: number, player: PlayerView, lineOfSight: LineOfSight): void {
    this.sightClock += dt;
    if (this.sightClock < this.balance.sightIntervalS) return;
    this.sightClock = 0;

    const eye = { x: player.x, z: player.z };
    const seen = this.units.some((u) => {
      const pos = u.vehicle.position();
      const from = { x: pos.x, z: pos.z, yaw: u.vehicle.yaw() };
      return (
        inSightCone(from, eye, this.balance.sightDistanceM, this.balance.sightConeDeg) &&
        lineOfSight(pos, eye)
      );
    });
    this.sighted = seen;
    this.sightedSeconds = seen ? this.sightedSeconds + this.balance.sightIntervalS : 0;
  }

  /**
   * Verfolger wählen: höchstens `min(stars, maxPursuers)`. Fehlt einer, übernimmt die nächste
   * Streife, die gerade nicht verfolgt. Ist sie weiter weg als `spawnMaxDistanceM`, wird sie
   * außerhalb des Blickfelds in 150 bis 250 m Abstand neu gesetzt (Plan Abschnitt 6.5).
   */
  private assignPursuers(player: PlayerView, stars: number): void {
    if (stars === 0) return;
    const wanted = Math.min(stars, this.balance.maxPursuers);
    const pursuing = () => this.units.filter((u) => u.officer.state === 'pursuit' || u.officer.state === 'search');
    let missing = wanted - pursuing().length;

    while (missing > 0) {
      const idle = this.units
        .filter((u) => u.officer.state === 'patrol' || u.officer.state === 'return')
        .map((u) => ({ u, d: Math.hypot(u.vehicle.position().x - player.x, u.vehicle.position().z - player.z) }))
        .sort((a, b) => a.d - b.d)[0];
      if (!idle) break;

      if (idle.d > this.balance.spawnMaxDistanceM) {
        const spot = pickSpawnSpot(
          this.spawnSpots,
          player,
          this.balance.spawnMinDistanceM,
          this.balance.spawnMaxDistanceM,
        );
        if (spot) idle.u.vehicle.teleport({ ...spot, yaw: yawTo(spot, player) });
      }
      idle.u.officer.assignPursuit(player);
      missing--;
    }
  }
}
