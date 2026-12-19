import type { Point } from './geometry';

/** Zustände einer Streife (Plan Abschnitt 6.4). */
export type OfficerState = 'patrol' | 'pursuit' | 'search' | 'return';

/** Was die Streife in diesem Schritt von der Welt weiß. */
export interface OfficerContext {
  /** Länge des Schritts in s. */
  dt: number;
  player: Point & { vx: number; vz: number };
  /** Die Streife hat Sicht auf den Spieler. */
  sees: boolean;
  /** Es gibt eine Fahndung (mindestens 1 Stern). */
  wanted: boolean;
  /** Abstand des Ziels, ab dem ein Wegpunkt als erreicht gilt. */
  reachedM: number;
  /** Vorausberechnung der Spielerposition für die Verfolgung, in s. */
  lookAheadS: number;
  /** Sekunden, die eine Streife zur letzten Position sucht. */
  searchS: number;
}

/** Ergebnis eines Schritts: wohin die Streife fährt und mit welchem Tempo. */
export interface OfficerOrder {
  target: Point;
  desiredKmh: number;
}

/**
 * Zustandsautomat einer Streife. Reine Logik: sie bekommt die Welt als Kontext und liefert
 * ein Ziel. Die Physik übernimmt das Auto (`PoliceSystem`).
 */
export class PoliceOfficer {
  state: OfficerState = 'patrol';
  /** Index des nächsten Wegpunkts auf der Route. */
  routeIndex = 0;
  private lastKnown: Point | undefined;
  private searchElapsed = 0;

  constructor(
    readonly route: readonly Point[],
    private readonly patrolKmh: number,
    private readonly pursuitKmh: number,
  ) {}

  /** Die Streife bekommt den Auftrag, den Spieler zu verfolgen. */
  assignPursuit(playerAt: Point): void {
    this.state = 'pursuit';
    this.lastKnown = { x: playerAt.x, z: playerAt.z };
    this.searchElapsed = 0;
  }

  /** Ein Schritt. `pos` ist die Position des Autos. */
  decide(pos: Point, ctx: OfficerContext): OfficerOrder {
    if (!ctx.wanted && this.state !== 'patrol') this.state = 'return';

    switch (this.state) {
      case 'patrol':
        if (ctx.wanted && ctx.sees) this.assignPursuit(ctx.player);
        else return this.patrol(pos, ctx);
        return this.pursue(ctx);

      case 'pursuit':
        if (!ctx.sees) {
          // Sichtverlust: zur letzten bekannten Position fahren.
          this.state = 'search';
          this.searchElapsed = 0;
          return this.search(pos, ctx);
        }
        this.lastKnown = { x: ctx.player.x, z: ctx.player.z };
        return this.pursue(ctx);

      case 'search':
        if (ctx.wanted && ctx.sees) {
          this.state = 'pursuit';
          return this.pursue(ctx);
        }
        return this.search(pos, ctx);

      case 'return':
        return this.returnToRoute(pos, ctx);
    }
  }

  /** Auf dem Route fahren. Erreichte Wegpunkte zählen weiter. */
  private patrol(pos: Point, ctx: OfficerContext): OfficerOrder {
    const target = this.route[this.routeIndex];
    if (dist(pos, target) < ctx.reachedM) {
      this.routeIndex = (this.routeIndex + 1) % this.route.length;
    }
    return { target: this.route[this.routeIndex], desiredKmh: this.patrolKmh };
  }

  /** Verfolgung: auf die vorausberechnete Position des Spielers zufahren. */
  private pursue(ctx: OfficerContext): OfficerOrder {
    const target = {
      x: ctx.player.x + ctx.player.vx * ctx.lookAheadS,
      z: ctx.player.z + ctx.player.vz * ctx.lookAheadS,
    };
    return { target, desiredKmh: this.pursuitKmh };
  }

  /** Suche: zur letzten bekannten Position. Danach oder nach der Zeit geht es zurück. */
  private search(pos: Point, ctx: OfficerContext): OfficerOrder {
    this.searchElapsed += ctx.dt;
    const target = this.lastKnown ?? pos;
    if (dist(pos, target) < ctx.reachedM || this.searchElapsed >= ctx.searchS) {
      this.state = 'return';
    }
    return { target, desiredKmh: this.patrolKmh };
  }

  /** Zurück zur Route: den nächsten Wegpunkt anfahren, dann wieder Patrouille. */
  private returnToRoute(pos: Point, ctx: OfficerContext): OfficerOrder {
    let best = 0;
    let bestDist = Infinity;
    this.route.forEach((p, i) => {
      const d = dist(pos, p);
      if (d < bestDist) {
        best = i;
        bestDist = d;
      }
    });
    this.routeIndex = best;
    if (bestDist < ctx.reachedM) this.state = 'patrol';
    return { target: this.route[best], desiredKmh: this.patrolKmh };
  }
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
