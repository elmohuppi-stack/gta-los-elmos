import { describe, it, expect } from 'vitest';
import MISSION_DATA from '../../data/missions.json';
import { MissionError, parseMissions } from '../../src/missions/definitions';

describe('Missionswerte', () => {
  it('liest die Datei und gibt den Diebstahl-Auftrag zurück', () => {
    const m = parseMissions(MISSION_DATA);
    expect(m.theft.targetVehicleId).toBe('sportwagen');
    expect(m.theft.rewardDollar).toBeGreaterThan(0);
  });

  it('lehnt leere Namen ab', () => {
    const bad = { theft: { ...MISSION_DATA.theft, giverKind: '' } };
    expect(() => parseMissions(bad)).toThrow(MissionError);
  });

  it('lehnt einen Radius von 0 ab', () => {
    const bad = { theft: { ...MISSION_DATA.theft, deliveryRadiusM: 0 } };
    expect(() => parseMissions(bad)).toThrow(/deliveryRadiusM/);
  });

  it('lehnt fehlende Abschnitte ab', () => {
    expect(() => parseMissions({})).toThrow(MissionError);
  });
});
