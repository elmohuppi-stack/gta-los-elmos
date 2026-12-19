import { describe, it, expect } from 'vitest';
import VEHICLE_DATA from '../../data/vehicles.json';
import { parseVehicleCatalog } from '../../src/vehicles/catalog';
import { allTexts, text, type TextKey } from '../../src/game/texts';
import { CELL_KINDS } from '../../src/world/city-grid';
import { isPlaceKind } from '../../src/world/city-layout';

describe('Texte aus data/texts.json', () => {
  it('hat einen Namen für jedes Fahrzeug im Katalog', () => {
    for (const spec of parseVehicleCatalog(VEHICLE_DATA)) {
      expect(allTexts()[`vehicle.${spec.id}`], spec.id).toBeTruthy();
    }
  });

  it('hat einen Namen für jeden Ort aus dem Raster', () => {
    const placeKinds = Object.values(CELL_KINDS).filter(isPlaceKind);
    for (const kind of placeKinds) {
      expect(allTexts()[`place.${kind}`], kind).toBeTruthy();
    }
  });

  it('ersetzt Platzhalter und lässt unbekannte stehen', () => {
    expect(text('hud.speed', { speed: 42 })).toBe('42 km/h');
    expect(text('hud.inCar', {})).toBe('{vehicle}');
  });

  it('zeigt bei einem unbekannten Schlüssel den Schlüssel', () => {
    expect(text('gibt.es.nicht' as TextKey)).toBe('gibt.es.nicht');
  });
});
