import { describe, it, expect, beforeEach } from 'vitest';
import CITY_TEXT from '../../data/city.txt?raw';
import VEHICLE_DATA from '../../data/vehicles.json';
import BALANCE_DATA from '../../data/balance.json';
import MISSION_DATA from '../../data/missions.json';
import { parseVehicleCatalog } from '../../src/vehicles/catalog';
import { parseCityGrid } from '../../src/world/city-grid';
import { buildCityLayout } from '../../src/world/city-layout';
import { parseBalance } from '../../src/wanted/balance';
import { parseMissions } from '../../src/missions/definitions';
import { Game, type GameInput } from '../../src/game/game';
import type { DriveInput, FootInput } from '../../src/engine/input';
import { PHYSICS_DT } from '../../src/physics/rapier';

const DT = PHYSICS_DT;

/** Eingabe, bei der nur E für einen Schritt gedrückt wird. */
class PressInput implements GameInput {
  interact = false;
  snapshot(): DriveInput {
    return { throttle: 0, brake: 0, steer: 0, handbrake: false };
  }
  footSnapshot(): FootInput {
    return { forward: 0, strafe: 0, run: false };
  }
  consumeInteract(): boolean {
    const v = this.interact;
    this.interact = false;
    return v;
  }
  consumeJump(): boolean {
    return false;
  }
  consumeReset(): boolean {
    return false;
  }
}

function run(game: Game, input: GameInput, seconds: number): void {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) game.tick(input, DT);
}

async function newGame(): Promise<Game> {
  return Game.create({
    catalog: parseVehicleCatalog(VEHICLE_DATA),
    layout: buildCityLayout(parseCityGrid(CITY_TEXT)),
    balance: parseBalance(BALANCE_DATA),
    missions: parseMissions(MISSION_DATA),
    seed: 1,
  });
}

describe('Diebstahl-Auftrag im Spiel', () => {
  let game: Game;
  const input = new PressInput();

  beforeEach(async () => {
    game = await newGame();
    run(game, input, 0.2);
  });

  it('nimmt den Auftrag beim Auftraggeber mit E an', () => {
    game.teleportTo(game.giverSpot);
    run(game, input, 0.2);
    expect(game.hint()).toBe('hint.acceptMission');
    input.interact = true;
    run(game, input, DT);
    expect(game.mission.stage).toBe('steal');
    expect(game.mode).toBe('foot');
  });

  it('beginnt die Lieferung erst, wenn der Spieler das Zielauto nimmt', () => {
    game.teleportTo(game.giverSpot);
    run(game, input, 0.2);
    input.interact = true;
    run(game, input, DT);

    // Ein anderes Auto nehmen: die Lieferung beginnt nicht.
    const other = game.vehicles.find((v) => v !== game.missionVehicle)!;
    const o = other.driver.body.translation();
    game.teleportTo({ x: o.x - 2, z: o.z, yaw: 0 });
    run(game, input, 0.2);
    input.interact = true;
    run(game, input, DT);
    expect(game.mode).toBe('car');
    expect(game.mission.stage).toBe('steal');
  });

  it('ist erledigt, wenn das Zielauto an der Werkstatt steht, und zahlt aus', () => {
    const start = game.wallet.money;
    game.teleportTo(game.giverSpot);
    run(game, input, 0.2);
    input.interact = true;
    run(game, input, DT);

    const t = game.missionVehicle.driver.body.translation();
    game.teleportTo({ x: t.x - 2, z: t.z, yaw: 0 });
    run(game, input, 0.2);
    input.interact = true;
    run(game, input, DT);
    expect(game.mission.stage).toBe('deliver');

    game.missionVehicle.driver.reset({
      x: game.deliverySpot.x,
      y: 1.2,
      z: game.deliverySpot.z,
      yaw: game.deliverySpot.yaw,
    });
    run(game, input, 1);
    expect(game.mission.stage).toBe('done');
    expect(game.wallet.money).toBe(start + parseMissions(MISSION_DATA).theft.rewardDollar);
  });

  it('zeigt die Markierung zuerst am Auftraggeber, dann am Zielauto, dann an der Werkstatt', () => {
    expect(game.missionMarker()).toEqual({ x: game.giverSpot.x, z: game.giverSpot.z });
    game.teleportTo(game.giverSpot);
    run(game, input, 0.2);
    input.interact = true;
    run(game, input, DT);
    const t = game.missionVehicle.driver.body.translation();
    expect(game.missionMarker()).toEqual({ x: t.x, z: t.z });
    game.mission.enteredVehicle(true);
    expect(game.missionMarker()).toEqual({ x: game.deliverySpot.x, z: game.deliverySpot.z });
  });

  it('schlägt bei Festnahme fehl und zieht Bargeld ab', () => {
    const { arrestPercent, arrestMinimum } = parseBalance(BALANCE_DATA).economy;
    game.teleportTo(game.giverSpot);
    run(game, input, 0.2);
    input.interact = true;
    run(game, input, DT);
    expect(game.mission.stage).toBe('steal');

    const before = game.wallet.money;
    game.arrestBus.emit('player:arrested', {});
    expect(game.mission.stage).toBe('failed');
    const expected = Math.max(arrestMinimum, Math.round(before * arrestPercent));
    expect(game.lastArrestPenalty).toBe(expected);
    expect(game.wallet.money).toBe(before - expected);
  });
});
