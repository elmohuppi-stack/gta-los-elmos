/**
 * Fahrzeugkatalog aus `data/vehicles.json`. Liest und prüft die Werte, bevor das Spiel
 * sie verwendet. Ohne `three` und ohne Rapier, damit es in Node testbar ist.
 */

import type { RaycastTuning } from './params';

/** Alles, was ein Fahrzeug zum Bauen und Fahren braucht. Maße in Metern, Masse in kg. */
export interface VehicleSpec extends RaycastTuning {
  readonly id: string;
  /** Darstellungsfarbe als Hex-Text, z. B. "#e0c24a". */
  readonly color: string;
  readonly mass: number;
  readonly chassis: { readonly hx: number; readonly hy: number; readonly hz: number };
  /** Halbe Spurbreite: Abstand der Räder zur Mitte, quer zur Fahrtrichtung. */
  readonly wheelTrack: number;
  /** Halber Radstand: Abstand der Achsen zur Mitte, in Fahrtrichtung. */
  readonly wheelBase: number;
  /** Haltbarkeit in Prozent-Punkten. Der Schaden kommt in Phase 3. */
  readonly durability: number;
}

export class CatalogError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CatalogError';
  }
}

const NUMBER_FIELDS = [
  'mass',
  'wheelTrack',
  'wheelBase',
  'maxSpeedKmh',
  'maxSteerRad',
  'engineForcePerWheel',
  'brakeForcePerWheel',
  'handbrakeForcePerWheel',
  'suspensionStiffness',
  'frictionSlip',
  'durability',
] as const;

const CHASSIS_FIELDS = ['hx', 'hy', 'hz'] as const;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/**
 * Prüft das Ergebnis von `JSON.parse` auf `data/vehicles.json` und liefert die Fahrzeuge.
 * Wirft mit Angabe des Fahrzeugs, wenn ein Wert fehlt, nicht endlich ist oder unplausibel ist.
 */
export function parseVehicleCatalog(data: unknown): VehicleSpec[] {
  if (!isRecord(data) || !Array.isArray(data.vehicles)) {
    throw new CatalogError('Erwartet ein Objekt mit dem Feld „vehicles“.');
  }
  if (data.vehicles.length === 0) {
    throw new CatalogError('Der Katalog ist leer.');
  }

  const ids = new Set<string>();
  return data.vehicles.map((raw, index) => {
    if (!isRecord(raw)) throw new CatalogError(`Fahrzeug ${index + 1}: kein Objekt.`);
    const id = raw.id;
    const where = typeof id === 'string' ? `Fahrzeug „${id}“` : `Fahrzeug ${index + 1}`;
    if (typeof id !== 'string' || id.length === 0) {
      throw new CatalogError(`${where}: „id“ fehlt.`);
    }
    if (ids.has(id)) throw new CatalogError(`${where}: „id“ kommt doppelt vor.`);
    ids.add(id);

    if (typeof raw.color !== 'string' || !HEX_COLOR.test(raw.color)) {
      throw new CatalogError(`${where}: „color“ muss ein Hex-Wert wie #e0c24a sein.`);
    }

    for (const field of NUMBER_FIELDS) {
      const value = raw[field];
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        throw new CatalogError(`${where}: „${field}“ muss eine positive Zahl sein.`);
      }
    }

    if (!isRecord(raw.chassis)) throw new CatalogError(`${where}: „chassis“ fehlt.`);
    for (const field of CHASSIS_FIELDS) {
      const value = raw.chassis[field];
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        throw new CatalogError(`${where}: „chassis.${field}“ muss eine positive Zahl sein.`);
      }
    }

    const num = (field: (typeof NUMBER_FIELDS)[number]) => raw[field] as number;
    const chassis = raw.chassis as Record<string, number>;
    if (num('durability') > 100) {
      throw new CatalogError(`${where}: „durability“ darf höchstens 100 sein.`);
    }
    if (num('wheelTrack') >= chassis.hx || num('wheelBase') >= chassis.hz) {
      throw new CatalogError(`${where}: die Räder liegen außerhalb des Chassis.`);
    }

    return {
      id,
      color: raw.color,
      mass: num('mass'),
      chassis: { hx: chassis.hx, hy: chassis.hy, hz: chassis.hz },
      wheelTrack: num('wheelTrack'),
      wheelBase: num('wheelBase'),
      maxSpeedKmh: num('maxSpeedKmh'),
      maxSteerRad: num('maxSteerRad'),
      engineForcePerWheel: num('engineForcePerWheel'),
      brakeForcePerWheel: num('brakeForcePerWheel'),
      handbrakeForcePerWheel: num('handbrakeForcePerWheel'),
      suspensionStiffness: num('suspensionStiffness'),
      frictionSlip: num('frictionSlip'),
      durability: num('durability'),
    };
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
