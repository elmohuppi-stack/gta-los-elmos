import { describe, it, expect } from 'vitest';
import VEHICLE_DATA from '../../data/vehicles.json';
import { CatalogError, parseVehicleCatalog } from '../../src/vehicles/catalog';

/** Ein gültiger Eintrag als Vorlage. Die Tests ändern je ein Feld. */
function validEntry(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'testwagen',
    color: '#102030',
    mass: 1000,
    chassis: { hx: 0.9, hy: 0.4, hz: 2 },
    wheelTrack: 0.75,
    wheelBase: 1.4,
    maxSpeedKmh: 150,
    maxSteerRad: 0.5,
    engineForcePerWheel: 2000,
    brakeForcePerWheel: 3000,
    handbrakeForcePerWheel: 4000,
    suspensionStiffness: 24,
    frictionSlip: 4,
    durability: 100,
    ...overrides,
  };
}

describe('Fahrzeugkatalog: data/vehicles.json', () => {
  const catalog = parseVehicleCatalog(VEHICLE_DATA);

  it('enthält die drei Autos aus Phase 1', () => {
    expect(catalog.map((v) => v.id)).toEqual(['kleinwagen', 'limousine', 'sportwagen']);
  });

  it('unterscheidet die Autos in Masse und Höchstgeschwindigkeit', () => {
    const byId = new Map(catalog.map((v) => [v.id, v]));
    expect(byId.get('limousine')!.mass).toBeGreaterThan(byId.get('kleinwagen')!.mass);
    expect(byId.get('sportwagen')!.maxSpeedKmh).toBeGreaterThan(byId.get('limousine')!.maxSpeedKmh);
  });
});

describe('Fahrzeugkatalog: Prüfung', () => {
  it('nimmt einen gültigen Eintrag an', () => {
    const [spec] = parseVehicleCatalog({ vehicles: [validEntry()] });
    expect(spec.id).toBe('testwagen');
    expect(spec.chassis.hz).toBe(2);
  });

  it('lehnt ein fehlendes Feld mit Namen ab', () => {
    const entry = validEntry();
    delete entry.mass;
    expect(() => parseVehicleCatalog({ vehicles: [entry] })).toThrow(CatalogError);
    expect(() => parseVehicleCatalog({ vehicles: [entry] })).toThrow(/„testwagen“.*„mass“/);
  });

  it('lehnt eine negative oder nicht endliche Zahl ab', () => {
    expect(() => parseVehicleCatalog({ vehicles: [validEntry({ mass: -5 })] })).toThrow(/„mass“/);
    expect(() => parseVehicleCatalog({ vehicles: [validEntry({ maxSpeedKmh: 'schnell' })] })).toThrow(
      /„maxSpeedKmh“/,
    );
  });

  it('lehnt doppelte ids ab', () => {
    expect(() => parseVehicleCatalog({ vehicles: [validEntry(), validEntry()] })).toThrow(/doppelt/);
  });

  it('lehnt eine ungültige Farbe ab', () => {
    expect(() => parseVehicleCatalog({ vehicles: [validEntry({ color: 'rot' })] })).toThrow(/color/);
  });

  it('lehnt Räder außerhalb des Chassis ab', () => {
    expect(() => parseVehicleCatalog({ vehicles: [validEntry({ wheelTrack: 1 })] })).toThrow(
      /außerhalb/,
    );
  });

  it('lehnt eine Haltbarkeit über 100 ab', () => {
    expect(() => parseVehicleCatalog({ vehicles: [validEntry({ durability: 120 })] })).toThrow(
      /durability/,
    );
  });

  it('lehnt einen leeren Katalog und falsche Form ab', () => {
    expect(() => parseVehicleCatalog({ vehicles: [] })).toThrow(/leer/);
    expect(() => parseVehicleCatalog({})).toThrow(/vehicles/);
    expect(() => parseVehicleCatalog(null)).toThrow(CatalogError);
  });
});
