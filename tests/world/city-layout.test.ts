import { describe, it, expect } from 'vitest';
import CITY_TEXT from '../../data/city.txt?raw';
import {
  CITY_SIZE,
  CityGridError,
  cellAt,
  isStreetPosition,
  parseCityGrid,
  type CellKind,
  type CityGrid,
} from '../../src/world/city-grid';
import { buildCityLayout, placeCenter, type CellRect } from '../../src/world/city-layout';

/** Baut ein Raster aus einer Funktion (x, y) → Art. Die Größe ist fest. */
function gridFrom(cell: (x: number, y: number) => CellKind): CityGrid {
  const rows: CellKind[][] = [];
  for (let y = 0; y < CITY_SIZE; y++) {
    const row: CellKind[] = [];
    for (let x = 0; x < CITY_SIZE; x++) row.push(cell(x, y));
    rows.push(row);
  }
  return { width: CITY_SIZE, height: CITY_SIZE, rows };
}

/** Prüft, ob die Rechtecke jedes Feld genau einmal abdecken und nur dessen Art haben. */
function expectExactCover(grid: CityGrid, rects: readonly CellRect[]): void {
  const hits = grid.rows.map((row) => row.map(() => 0));
  for (const rect of rects) {
    for (let y = rect.y; y < rect.y + rect.h; y++) {
      for (let x = rect.x; x < rect.x + rect.w; x++) {
        hits[y][x]++;
        expect(cellAt(grid, x, y), `Feld (${x}, ${y})`).toBe(rect.kind);
      }
    }
  }
  for (let y = 0; y < CITY_SIZE; y++) {
    for (let x = 0; x < CITY_SIZE; x++) {
      expect(hits[y][x], `Feld (${x}, ${y}) genau einmal`).toBe(1);
    }
  }
}

describe('Stadt-Layout: Rechtecke', () => {
  it('deckt jedes Feld genau einmal mit der richtigen Art ab', () => {
    const grid = gridFrom((x, y) => (isStreetPosition(x, y) ? 'street' : 'sidewalk'));
    expectExactCover(grid, buildCityLayout(grid).rects);
  });

  it('fasst eine Fläche gleicher Art zu einem Rechteck zusammen', () => {
    const grid = gridFrom((x, y) => (isStreetPosition(x, y) ? 'street' : 'building'));
    const rects = buildCityLayout(grid).rects;
    // Jeder Block ist eine 5 × 5 Gebäudefläche, also genau ein Rechteck pro Block.
    const buildings = rects.filter((r) => r.kind === 'building');
    expect(buildings).toHaveLength(16);
    for (const b of buildings) {
      expect(b.w).toBe(5);
      expect(b.h).toBe(5);
    }
  });

  it('deckt die echten Stadtdaten ohne Lücke und ohne Überlappung ab', () => {
    const grid = parseCityGrid(CITY_TEXT);
    expectExactCover(grid, buildCityLayout(grid).rects);
  });
});

describe('Stadt-Layout: Orte', () => {
  const grid = parseCityGrid(CITY_TEXT);
  const { places } = buildCityLayout(grid);

  it('findet jeden Ort aus den Daten, Tankstellen zweimal', () => {
    const count = (kind: string) => places.filter((p) => p.kind === kind).length;
    expect(count('police-station')).toBe(1);
    expect(count('apartment')).toBe(1);
    expect(count('workshop')).toBe(1);
    expect(count('garage')).toBe(1);
    expect(count('gas-station')).toBe(2);
    expect(places).toHaveLength(6);
  });

  it('liefert die linke obere Ecke so, dass der 3 × 3 Bereich gleicher Art ist', () => {
    for (const place of places) {
      for (let dy = 0; dy < 3; dy++) {
        for (let dx = 0; dx < 3; dx++) {
          expect(cellAt(grid, place.x + dx, place.y + dy)).toBe(place.kind);
        }
      }
    }
  });

  it('ordnet jeden Ort einem Viertel zu', () => {
    const polizei = places.find((p) => p.kind === 'police-station');
    // Polizei liegt im Downtown-Block links oben.
    expect(polizei?.quarter).toBe('downtown');
    const garage = places.find((p) => p.kind === 'garage');
    expect(garage?.quarter).toBe('industrial');
  });

  it('berechnet den Mittelpunkt eines Ortes', () => {
    expect(placeCenter({ kind: 'garage', x: 8, y: 14, quarter: 'industrial' })).toEqual({
      x: 9.5,
      y: 15.5,
    });
  });
});

describe('Stadt-Layout: Fehler', () => {
  it('lehnt einen Ort ab, der kein 3 × 3 Bereich ist', () => {
    // Zwei Garagenfelder in einer Zeile, ohne dass der Bereich 3 × 3 wird.
    const grid = gridFrom((x, y) => {
      if (x === 2 && y === 2) return 'garage';
      if (x === 3 && y === 2) return 'garage';
      return 'sidewalk';
    });
    expect(() => buildCityLayout(grid)).toThrow(CityGridError);
    expect(() => buildCityLayout(grid)).toThrow(/„garage“ bei \(2, 2\)/);
  });

  it('lehnt einen Ort ab, dessen 3 × 3 Bereich gemischte Arten hat', () => {
    const grid = gridFrom((x, y) => {
      if (x >= 2 && x <= 4 && y >= 2 && y <= 4) return x === 4 && y === 4 ? 'building' : 'apartment';
      return 'sidewalk';
    });
    expect(() => buildCityLayout(grid)).toThrow(/„apartment“ bei \(2, 2\)/);
  });
});
