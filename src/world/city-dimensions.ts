/**
 * Maße der Stadt in Metern. Darstellung und Physik lesen dieselben Werte, damit Häuser
 * dort stehen, wo sie gezeichnet werden. Ohne `three`, damit es in Node testbar bleibt.
 */

import { CITY_SIZE, type CellKind } from './city-grid';

/**
 * Meter pro Feld. Eine Straße ist ein Feld breit, also 10 m. Ein Block ist 5 Felder, also 50 m.
 * Die Stadt ist 250 m × 250 m groß und liegt mit ihrer Mitte im Ursprung.
 */
export const METERS_PER_CELL = 10;
/** Kantenlänge der ganzen Stadt in Metern. */
export const CITY_METERS = CITY_SIZE * METERS_PER_CELL;

/**
 * Höhe der Gebäude in Metern. Platzhalter, bis es echte Modelle gibt. Die Werte sind
 * Darstellung und Kollision zugleich, daher stehen sie hier und nicht im Renderer.
 */
const BUILDING_HEIGHT: Partial<Record<CellKind, number>> = {
  building: 14,
  garage: 4,
  apartment: 18,
  workshop: 6,
  'gas-station': 5,
  'police-station': 10,
};

/** Höhe der Bordsteinkante in Metern. Ein Fahrzeug kann sie überfahren, ein Mensch steigt drauf. */
export const CURB_HEIGHT = 0.15;

/** Oberkante der Bodenflächen in Metern. Gehweg liegt auf dem Bordstein. */
const GROUND_TOP: Partial<Record<CellKind, number>> = {
  street: 0.05,
  alley: 0.05,
  sidewalk: CURB_HEIGHT,
  park: 0.08,
};

/** Gebäudehöhe in Metern, oder undefined, wenn die Art kein Gebäude ist. */
export function buildingHeight(kind: CellKind): number | undefined {
  return BUILDING_HEIGHT[kind];
}

/** Oberkante des Bodens in Metern, oder undefined, wenn die Art kein Boden ist. */
export function groundTop(kind: CellKind): number | undefined {
  return GROUND_TOP[kind];
}

/** Mitte eines Rechtecks in Feldern, umgerechnet in Weltkoordinaten (Meter, Mitte der Stadt = 0). */
export function rectCenterMeters(rect: { x: number; y: number; w: number; h: number }): {
  x: number;
  z: number;
} {
  return {
    x: (rect.x + rect.w / 2) * METERS_PER_CELL - CITY_METERS / 2,
    z: (rect.y + rect.h / 2) * METERS_PER_CELL - CITY_METERS / 2,
  };
}

/** Umrechnung eines Feldpunkts (Feldkoordinaten, Fließkomma) in Weltkoordinaten. */
export function cellToMeters(cx: number, cy: number): { x: number; z: number } {
  return {
    x: cx * METERS_PER_CELL - CITY_METERS / 2,
    z: cy * METERS_PER_CELL - CITY_METERS / 2,
  };
}
