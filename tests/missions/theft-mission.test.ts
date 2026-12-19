import { describe, it, expect } from 'vitest';
import { EventBus } from '../../src/engine/events';
import { TheftMission, type MissionEvents } from '../../src/missions/theft-mission';
import type { TheftMissionDef } from '../../src/missions/definitions';

const DEF: TheftMissionDef = {
  id: 'theft-test',
  giverKind: 'garage',
  deliveryKind: 'workshop',
  targetVehicleId: 'sportwagen',
  rewardDollar: 1200,
  deliveryRadiusM: 10,
  deliveryMaxKmh: 10,
};

function setup() {
  const bus = new EventBus<MissionEvents>();
  const events: string[] = [];
  bus.on('mission:started', () => events.push('started'));
  bus.on('mission:completed', (e) => events.push(`completed:${e.reward}`));
  bus.on('mission:failed', (e) => events.push(`failed:${e.reason}`));
  return { mission: new TheftMission(DEF, bus), events };
}

describe('Diebstahl-Auftrag', () => {
  it('startet im Angebot und wird erst mit Annahme aktiv', () => {
    const { mission, events } = setup();
    expect(mission.stage).toBe('offer');
    expect(mission.accept()).toBe(true);
    expect(mission.stage).toBe('steal');
    expect(mission.accept()).toBe(false);
    expect(events).toEqual(['started']);
  });

  it('beginnt die Lieferung nur mit dem Zielauto', () => {
    const { mission } = setup();
    mission.accept();
    mission.enteredVehicle(false);
    expect(mission.stage).toBe('steal');
    mission.enteredVehicle(true);
    expect(mission.stage).toBe('deliver');
  });

  it('ist erledigt, wenn das Auto nah und langsam an der Lieferstelle steht', () => {
    const { mission, events } = setup();
    mission.accept();
    mission.enteredVehicle(true);
    mission.update(50, 0);
    expect(mission.stage).toBe('deliver');
    mission.update(5, 40);
    expect(mission.stage).toBe('deliver');
    mission.update(5, 3);
    expect(mission.stage).toBe('done');
    expect(events).toContain('completed:1200');
  });

  it('schlägt bei Festnahme fehl, aber nur während des Auftrags', () => {
    const { mission, events } = setup();
    expect(mission.failByArrest()).toBe(false);
    mission.accept();
    expect(mission.failByArrest()).toBe(true);
    expect(mission.stage).toBe('failed');
    expect(events).toContain('failed:arrest');
  });
});
