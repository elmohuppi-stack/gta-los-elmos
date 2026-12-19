import { describe, it, expect } from 'vitest';
import CITY_TEXT from '../../data/city.txt?raw';
import { parseCityGrid } from '../../src/world/city-grid';
import { buildCityLayout } from '../../src/world/city-layout';
import { isOnStreetMeters, parkedCarSpots, streetSpotNearPlace } from '../../src/world/city-spawns';
import { seededRandom } from '../../src/world/random';
import { CITY_METERS, METERS_PER_CELL } from '../../src/world/city-dimensions';

const grid = parseCityGrid(CITY_TEXT);
const layout = buildCityLayout(grid);

describe('Parkende Autos', () => {
  it('verteilt Parkplätze mit einem festen Seed immer gleich', () => {
    const a = parkedCarSpots(seededRandom(7), 0.4);
    const b = parkedCarSpots(seededRandom(7), 0.4);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(5);
  });

  it('setzt jeden Parkplatz auf eine Straße, nicht auf Gehweg oder Gebäude', () => {
    for (const spot of parkedCarSpots(seededRandom(3), 1)) {
      expect(isOnStreetMeters(grid, spot.x, spot.z), `(${spot.x}, ${spot.z})`).toBe(true);
    }
  });

  it('hält den Startbereich frei', () => {
    const avoid = [{ x: -120, z: -100, radius: 30 }];
    for (const spot of parkedCarSpots(seededRandom(5), 1, avoid)) {
      expect(Math.hypot(spot.x + 120, spot.z + 100)).toBeGreaterThanOrEqual(30);
    }
  });

  it('bleibt innerhalb der Stadt', () => {
    const half = CITY_METERS / 2;
    for (const spot of parkedCarSpots(seededRandom(9), 1)) {
      expect(Math.abs(spot.x)).toBeLessThan(half);
      expect(Math.abs(spot.z)).toBeLessThan(half);
    }
  });
});

describe('Teleport zu einem Ort', () => {
  it('liegt für jeden Ort auf einer Straße, nahe am Ort', () => {
    for (const place of layout.places) {
      const spot = streetSpotNearPlace(place);
      expect(isOnStreetMeters(grid, spot.x, spot.z), place.kind).toBe(true);
      // Höchstens drei Felder vom Ort entfernt, damit man nicht quer durch die Stadt fährt.
      const cx = (spot.x + CITY_METERS / 2) / METERS_PER_CELL;
      const cy = (spot.z + CITY_METERS / 2) / METERS_PER_CELL;
      expect(Math.hypot(cx - (place.x + 1.5), cy - (place.y + 1.5)), place.kind).toBeLessThan(4);
    }
  });
});
