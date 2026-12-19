/**
 * Startpunkte in der Stadt: parkende Autos und Teleportziele. Reine Geometrie auf dem
 * festen Straßenraster (`city-grid.ts`), ohne Physik und ohne Rendering.
 */

import { BLOCK_SIZE, CITY_BLOCKS, PITCH, STREET_WIDTH, cellAt, type CityGrid } from './city-grid';
import { CITY_METERS, METERS_PER_CELL, cellToMeters } from './city-dimensions';
import type { Place } from './city-layout';

/** Position und Blickrichtung in Metern. yaw = 0 bedeutet Fahrtrichtung +z. */
export interface GroundSpot {
  x: number;
  z: number;
  yaw: number;
}

/** Abstand der Fahrzeugmitte zur Straßenmitte, in Feldern. Liegt nahe am Bordstein. */
const PARK_OFFSET = 0.35;

/**
 * Parkplätze am Straßenrand. Jeder Straßenabschnitt zwischen zwei Kreuzungen bekommt mit
 * `probability` ein Auto, links oder rechts davon (zufällig). Plätze im Umkreis von
 * `avoid` fallen weg, damit der Startpunkt frei bleibt.
 */
export function parkedCarSpots(
  rng: () => number,
  probability: number,
  avoid: readonly { x: number; z: number; radius: number }[] = [],
): GroundSpot[] {
  const spots: GroundSpot[] = [];
  const candidates: GroundSpot[] = [];

  // Senkrechte Straßen: Spalten x = k * PITCH. Abschnitte liegen zwischen den Kreuzungen.
  for (let k = 0; k <= CITY_BLOCKS; k++) {
    const sx = k * PITCH;
    for (let by = 0; by < CITY_BLOCKS; by++) {
      const cy = by * PITCH + STREET_WIDTH + BLOCK_SIZE / 2;
      for (const side of [-1, 1]) {
        const { x, z } = cellToMeters(sx + STREET_WIDTH / 2 + side * PARK_OFFSET, cy);
        candidates.push({ x, z, yaw: 0 });
      }
    }
  }
  // Waagerechte Straßen: Zeilen y = k * PITCH.
  for (let k = 0; k <= CITY_BLOCKS; k++) {
    const sy = k * PITCH;
    for (let bx = 0; bx < CITY_BLOCKS; bx++) {
      const cx = bx * PITCH + STREET_WIDTH + BLOCK_SIZE / 2;
      for (const side of [-1, 1]) {
        const { x, z } = cellToMeters(cx, sy + STREET_WIDTH / 2 + side * PARK_OFFSET);
        candidates.push({ x, z, yaw: Math.PI / 2 });
      }
    }
  }

  for (const spot of candidates) {
    if (rng() >= probability) continue;
    const blocked = avoid.some((a) => Math.hypot(spot.x - a.x, spot.z - a.z) < a.radius);
    if (!blocked) spots.push(spot);
  }
  return spots;
}

/**
 * Teleportziel für einen Ort: der Punkt auf der nächsten Straße, auf der Höhe des Ortes.
 * So steht man nach dem Teleport an einer Straße und nicht in einem Gebäude.
 */
export function streetSpotNearPlace(place: Place): GroundSpot {
  const cx = place.x + 1.5;
  const cy = place.y + 1.5;
  const nearestColumn = Math.round(cx / PITCH) * PITCH;
  const nearestRow = Math.round(cy / PITCH) * PITCH;

  if (Math.abs(cx - nearestColumn) <= Math.abs(cy - nearestRow)) {
    // Senkrechte Straße: Mitte der Fahrspur, Blick nach +z.
    const { x, z } = cellToMeters(nearestColumn + STREET_WIDTH / 2, cy);
    return { x, z, yaw: 0 };
  }
  const { x, z } = cellToMeters(cx, nearestRow + STREET_WIDTH / 2);
  return { x, z, yaw: Math.PI / 2 };
}

/** Prüft, ob ein Punkt (Meter) auf einem Straßenfeld liegt. Außerhalb der Stadt: false. */
export function isOnStreetMeters(grid: CityGrid, x: number, z: number): boolean {
  const cx = Math.floor((x + CITY_METERS / 2) / METERS_PER_CELL);
  const cy = Math.floor((z + CITY_METERS / 2) / METERS_PER_CELL);
  if (cx < 0 || cy < 0 || cx >= grid.width || cy >= grid.height) return false;
  return cellAt(grid, cx, cy) === 'street';
}
