import { describe, it, expect } from 'vitest';
import CITY_TEXT from '../../data/city.txt?raw';
import {
  CITY_SIZE,
  CityGridError,
  cellAt,
  cellsOfKind,
  isStreetPosition,
  parseCityGrid,
  quarterOf,
  type CellKind,
  type Quarter,
} from '../../src/world/city-grid';

/** Baut ein gültiges Raster mit Straßen und einem Feld als Gasse. Rest: Gehweg. */
function sampleText(overrides: Record<string, string> = {}): string {
  const rows: string[] = [];
  for (let y = 0; y < CITY_SIZE; y++) {
    let line = '';
    for (let x = 0; x < CITY_SIZE; x++) {
      line += isStreetPosition(x, y) ? '=' : '.';
    }
    rows.push(line);
  }
  for (const [key, char] of Object.entries(overrides)) {
    const [x, y] = key.split(',').map(Number);
    rows[y] = rows[y].slice(0, x) + char + rows[y].slice(x + 1);
  }
  return rows.join('\n');
}

describe('Stadt-Raster: Parser', () => {
  it('liest ein gültiges Raster mit der erwarteten Größe', () => {
    const grid = parseCityGrid(sampleText());
    expect(grid.width).toBe(CITY_SIZE);
    expect(grid.height).toBe(CITY_SIZE);
    expect(cellAt(grid, 0, 0)).toBe<CellKind>('street');
    expect(cellAt(grid, 1, 1)).toBe<CellKind>('sidewalk');
  });

  it('übernimmt eine Gasse aus dem Text', () => {
    const grid = parseCityGrid(sampleText({ '2,2': '~' }));
    expect(cellAt(grid, 2, 2)).toBe<CellKind>('alley');
  });

  it('nimmt Windows-Zeilenenden an', () => {
    const grid = parseCityGrid(sampleText().replace(/\n/g, '\r\n'));
    expect(grid.height).toBe(CITY_SIZE);
  });

  it('lehnt unbekannte Zeichen mit Position ab', () => {
    expect(() => parseCityGrid(sampleText({ '3,4': 'X' }))).toThrow(CityGridError);
    expect(() => parseCityGrid(sampleText({ '3,4': 'X' }))).toThrow(/Zeile 5, Spalte 4/);
  });

  it('lehnt Zeilen unterschiedlicher Länge ab', () => {
    const lines = sampleText().split('\n');
    lines[3] = lines[3] + '.';
    expect(() => parseCityGrid(lines.join('\n'))).toThrow(/Zeile 4/);
  });

  it('lehnt falsche Zeilenanzahl ab', () => {
    const lines = sampleText().split('\n');
    lines.pop();
    expect(() => parseCityGrid(lines.join('\n'))).toThrow(/Erwartet/);
  });
});

describe('Stadt-Raster: Viertel', () => {
  const corners: [number, number, Quarter][] = [
    [1, 1, 'downtown'],
    [CITY_SIZE - 2, 1, 'residential'],
    [1, CITY_SIZE - 2, 'industrial'],
    [CITY_SIZE - 2, CITY_SIZE - 2, 'suburb'],
  ];

  it.each(corners)('ordnet Feld (%i, %i) dem Viertel %s zu', (x, y, quarter) => {
    expect(quarterOf(x, y)).toBe(quarter);
  });

  it('kennt alle vier Viertel auf dem Raster', () => {
    const seen = new Set<Quarter>();
    for (let y = 0; y < CITY_SIZE; y++) {
      for (let x = 0; x < CITY_SIZE; x++) seen.add(quarterOf(x, y));
    }
    expect(seen.size).toBe(4);
  });
});

describe('data/city.txt', () => {
  const grid = parseCityGrid(CITY_TEXT);

  it('ist ein gültiges Raster', () => {
    expect(grid.height).toBe(CITY_SIZE);
  });

  it('hat die Straßen genau auf den Straßenpositionen', () => {
    for (let y = 0; y < CITY_SIZE; y++) {
      for (let x = 0; x < CITY_SIZE; x++) {
        const isStreet = cellAt(grid, x, y) === 'street';
        expect(isStreet, `Feld (${x}, ${y})`).toBe(isStreetPosition(x, y));
      }
    }
  });

  it('hat die Orte aus Plan Abschnitt 5.1 je einmal, Tankstellen zweimal', () => {
    // Ein Ort ist 3 × 3 Felder groß, daher geteilt durch 9.
    const countBlocks = (kind: CellKind) => cellsOfKind(grid, kind).length / 9;
    expect(countBlocks('police-station')).toBe(1);
    expect(countBlocks('apartment')).toBe(1);
    expect(countBlocks('workshop')).toBe(1);
    expect(countBlocks('garage')).toBe(1);
    expect(countBlocks('gas-station')).toBe(2);
  });

  it('hat in jedem Viertel mindestens ein Versteck (Gasse oder Garage)', () => {
    const hideQuarters = new Set<Quarter>();
    for (const kind of ['alley', 'garage'] as const) {
      for (const { x, y } of cellsOfKind(grid, kind)) {
        hideQuarters.add(quarterOf(x, y));
      }
    }
    expect([...hideQuarters].sort()).toEqual(
      ['downtown', 'industrial', 'residential', 'suburb'].sort(),
    );
  });

  it('hat 20 bis 30 Gebäude (zusammenhängende Gebäudefelder zählen einzeln)', () => {
    // Ein Gebäude ist ein zusammenhängendes Feld aus Gebäude- oder Ortszeichen.
    // Eine Gasse teilt einen Block in zwei Gebäude.
    const buildingKinds = new Set<CellKind>([
      'building',
      'police-station',
      'apartment',
      'workshop',
      'garage',
      'gas-station',
    ]);
    const seen = new Set<string>();
    let buildings = 0;
    for (let y = 0; y < CITY_SIZE; y++) {
      for (let x = 0; x < CITY_SIZE; x++) {
        const key = `${x},${y}`;
        if (seen.has(key) || !buildingKinds.has(cellAt(grid, x, y))) continue;
        buildings++;
        const stack = [[x, y]];
        seen.add(key);
        while (stack.length > 0) {
          const [cx, cy] = stack.pop()!;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = cx + dx;
            const ny = cy + dy;
            const nKey = `${nx},${ny}`;
            if (nx < 0 || ny < 0 || nx >= CITY_SIZE || ny >= CITY_SIZE) continue;
            if (seen.has(nKey) || !buildingKinds.has(cellAt(grid, nx, ny))) continue;
            seen.add(nKey);
            stack.push([nx, ny]);
          }
        }
      }
    }
    expect(buildings).toBeGreaterThanOrEqual(20);
    expect(buildings).toBeLessThanOrEqual(30);
  });
});
