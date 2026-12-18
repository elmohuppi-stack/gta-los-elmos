/**
 * Stadt-Raster: liest `data/city.txt` und prüft es. Ein Zeichen ist ein Feld.
 * Kein Rendering hier, damit das Raster in Node testbar bleibt (CLAUDE.md, Regel 3).
 *
 * Das Raster besteht aus Blöcken und Straßen. Eine Straße ist ein Feld breit,
 * ein Block ist BLOCK_SIZE Felder breit. Die Straßen liegen bei x und y
 * jeweils auf den Vielfachen von PITCH (0, 6, 12, ...), die Blöcke dazwischen.
 * Die Größe ergibt sich daraus: BLOCKS * PITCH + STREET_WIDTH.
 */

/** Anzahl Blöcke pro Achse (4 × 4, Plan Abschnitt 5.1). */
export const CITY_BLOCKS = 4;
/** Kantenlänge eines Blocks in Feldern. */
export const BLOCK_SIZE = 5;
/** Breite einer Straße in Feldern. */
export const STREET_WIDTH = 1;
/** Abstand von Straße zu Straße in Feldern. */
export const PITCH = BLOCK_SIZE + STREET_WIDTH;
/** Gesamtkantenlänge des Rasters in Feldern. */
export const CITY_SIZE = CITY_BLOCKS * PITCH + STREET_WIDTH;

/**
 * Zeichen des Rasters und ihre Bedeutung. Die Liste steht auch in
 * `docs/03-plan.md`, Abschnitt 5.2, und dort bitte gemeinsam pflegen.
 */
export const CELL_KINDS = {
  '=': 'street',
  '.': 'sidewalk',
  '#': 'building',
  '~': 'alley',
  P: 'park',
  G: 'garage',
  A: 'apartment',
  W: 'workshop',
  T: 'gas-station',
  S: 'police-station',
} as const;

export type CellChar = keyof typeof CELL_KINDS;
export type CellKind = (typeof CELL_KINDS)[CellChar];

/** Viertel nach Blockquadranten: Downtown NW, Wohnviertel NO, Industrie SW, Vorstadt SO. */
export type Quarter = 'downtown' | 'residential' | 'industrial' | 'suburb';

export interface CityGrid {
  readonly width: number;
  readonly height: number;
  /** Zeilen von oben (y = 0) nach unten, Spalten von links (x = 0). */
  readonly rows: readonly (readonly CellKind[])[];
}

/** Wirft einen Fehler mit Position, wenn das Raster ungültig ist. */
export class CityGridError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CityGridError';
  }
}

const KNOWN_CHARS = new Set<string>(Object.keys(CELL_KINDS));

/**
 * Liest und prüft ein Stadt-Raster aus Text.
 * Prüft: Zeilen gleich lang, nur bekannte Zeichen, quadratisch und in der erwarteten Größe.
 * Die Größe ist fest, weil Viertel und Straßenlinien daran hängen.
 */
export function parseCityGrid(text: string): CityGrid {
  const lines = text.replace(/\r\n/g, '\n').split('\n').filter((line) => line.length > 0);
  if (lines.length !== CITY_SIZE) {
    throw new CityGridError(`Erwartet ${CITY_SIZE} Zeilen, gefunden ${lines.length}.`);
  }

  const rows = lines.map((line, y) => {
    if (line.length !== CITY_SIZE) {
      throw new CityGridError(
        `Zeile ${y + 1}: erwartet ${CITY_SIZE} Zeichen, gefunden ${line.length}.`,
      );
    }
    return [...line].map((char, x) => {
      if (!KNOWN_CHARS.has(char)) {
        throw new CityGridError(`Zeile ${y + 1}, Spalte ${x + 1}: unbekanntes Zeichen „${char}“.`);
      }
      return CELL_KINDS[char as CellChar];
    });
  });

  return { width: CITY_SIZE, height: CITY_SIZE, rows };
}

/** Art des Feldes bei (x, y). Wirft, wenn außerhalb des Rasters. */
export function cellAt(grid: CityGrid, x: number, y: number): CellKind {
  if (x < 0 || y < 0 || x >= grid.width || y >= grid.height) {
    throw new CityGridError(`Feld (${x}, ${y}) liegt außerhalb des Rasters.`);
  }
  return grid.rows[y][x];
}

/** Liegt das Feld auf einer Straße (Zeile oder Spalte aus dem Straßenraster)? */
export function isStreetPosition(x: number, y: number): boolean {
  return x % PITCH < STREET_WIDTH || y % PITCH < STREET_WIDTH;
}

/**
 * Viertel eines Feldes nach Blockquadrant. Eine Straße zwischen zwei Vierteln
 * gehört zu dem Viertel rechts bzw. darunter. So hat jedes Feld genau ein Viertel.
 */
export function quarterOf(x: number, y: number): Quarter {
  const half = CITY_BLOCKS / 2;
  const bx = Math.min(Math.floor(x / PITCH), CITY_BLOCKS - 1);
  const by = Math.min(Math.floor(y / PITCH), CITY_BLOCKS - 1);
  const west = bx < half;
  const north = by < half;
  if (north && west) return 'downtown';
  if (north) return 'residential';
  if (west) return 'industrial';
  return 'suburb';
}

/** Alle Felder mit der gegebenen Art, als Koordinaten. */
export function cellsOfKind(grid: CityGrid, kind: CellKind): { x: number; y: number }[] {
  const found: { x: number; y: number }[] = [];
  grid.rows.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell === kind) found.push({ x, y });
    });
  });
  return found;
}
