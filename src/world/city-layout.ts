/**
 * Stadt-Layout: zerlegt das Raster in Rechtecke gleicher Art und findet die Orte.
 * Ohne `three`, damit es in Node testbar bleibt (CLAUDE.md, Regel 3). Die Darstellung
 * baut daraus Meshes, sie entscheidet hier nichts über Höhen oder Farben.
 */

import {
  CityGridError,
  cellAt,
  quarterOf,
  type CellKind,
  type CityGrid,
  type Quarter,
} from './city-grid';

/** Ein Ort ist 3 × 3 Felder groß (Plan Abschnitt 5.2). */
export const PLACE_SIZE = 3;

/** Die Arten, die als Ort gelten. Parks sind kein Ort, sie sind nur ein Feldbereich. */
export type PlaceKind = Extract<
  CellKind,
  'garage' | 'apartment' | 'workshop' | 'gas-station' | 'police-station'
>;

const PLACE_KINDS = new Set<CellKind>([
  'garage',
  'apartment',
  'workshop',
  'gas-station',
  'police-station',
]);

export function isPlaceKind(kind: CellKind): kind is PlaceKind {
  return PLACE_KINDS.has(kind);
}

/** Rechteck in Feldern. (x, y) ist die linke obere Ecke, w und h sind Breite und Höhe. */
export interface CellRect {
  readonly kind: CellKind;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Ein Ort: 3 × 3 Felder gleicher Art. (x, y) ist die linke obere Ecke. */
export interface Place {
  readonly kind: PlaceKind;
  readonly x: number;
  readonly y: number;
  readonly quarter: Quarter;
}

export interface CityLayout {
  /**
   * Rechtecke, die das ganze Raster ohne Überlappung abdecken. Gleich benachbarte Felder
   * derselben Art werden zu einem Rechteck zusammengefasst, damit weniger Meshes entstehen.
   */
  readonly rects: readonly CellRect[];
  readonly places: readonly Place[];
}

/** Baut das Layout aus einem gelesenen Raster. Wirft, wenn ein Ort keine 3 × 3 Felder ist. */
export function buildCityLayout(grid: CityGrid): CityLayout {
  return { rects: coverWithRects(grid), places: findPlaces(grid) };
}

/**
 * Greedy-Zerlegung: von oben links nach unten rechts. Ein Rechteck wird so breit wie
 * möglich, dann so hoch wie möglich, solange jede Zeile dieselbe Art und Breite hat.
 */
function coverWithRects(grid: CityGrid): CellRect[] {
  const done = grid.rows.map((row) => row.map(() => false));
  const rects: CellRect[] = [];

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      if (done[y][x]) continue;
      const kind = cellAt(grid, x, y);

      let w = 1;
      while (x + w < grid.width && !done[y][x + w] && cellAt(grid, x + w, y) === kind) w++;

      let h = 1;
      while (y + h < grid.height && rowMatches(grid, done, kind, x, y + h, w)) h++;

      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) done[y + dy][x + dx] = true;
      }
      rects.push({ kind, x, y, w, h });
    }
  }
  return rects;
}

function rowMatches(
  grid: CityGrid,
  done: boolean[][],
  kind: CellKind,
  x: number,
  y: number,
  w: number,
): boolean {
  for (let dx = 0; dx < w; dx++) {
    if (done[y][x + dx] || cellAt(grid, x + dx, y) !== kind) return false;
  }
  return true;
}

/**
 * Findet jeden Ort über seine linke obere Ecke: die erste Stelle, die von links oben
 * gelesen auf eine Ortsart trifft. Der ganze 3 × 3 Bereich muss dieselbe Art haben.
 */
function findPlaces(grid: CityGrid): Place[] {
  const claimed = grid.rows.map((row) => row.map(() => false));
  const places: Place[] = [];

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      if (claimed[y][x]) continue;
      const kind = cellAt(grid, x, y);
      if (!isPlaceKind(kind)) continue;

      for (let dy = 0; dy < PLACE_SIZE; dy++) {
        for (let dx = 0; dx < PLACE_SIZE; dx++) {
          const cx = x + dx;
          const cy = y + dy;
          const inside = cx < grid.width && cy < grid.height;
          if (!inside || claimed[cy][cx] || cellAt(grid, cx, cy) !== kind) {
            throw new CityGridError(
              `Ort „${kind}“ bei (${x}, ${y}) ist kein ${PLACE_SIZE} × ${PLACE_SIZE} großer Bereich gleicher Felder.`,
            );
          }
          claimed[cy][cx] = true;
        }
      }
      places.push({ kind, x, y, quarter: quarterOf(x + 1, y + 1) });
    }
  }
  return places;
}

/**
 * Mittelpunkt eines Ortes in Feldkoordinaten. Feldkanten liegen auf ganzen Zahlen,
 * daher ist der Mittelpunkt eines 3 × 3 Ortes bei x + 1.5.
 */
export function placeCenter(place: Place): { x: number; y: number } {
  return { x: place.x + PLACE_SIZE / 2, y: place.y + PLACE_SIZE / 2 };
}
