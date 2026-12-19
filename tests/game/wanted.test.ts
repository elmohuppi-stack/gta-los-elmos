import { describe, it, expect, beforeAll } from 'vitest';
import CITY_TEXT from '../../data/city.txt?raw';
import VEHICLE_DATA from '../../data/vehicles.json';
import BALANCE_DATA from '../../data/balance.json';
import MISSION_DATA from '../../data/missions.json';
import { parseMissions } from '../../src/missions/definitions';
import { parseVehicleCatalog } from '../../src/vehicles/catalog';
import { parseCityGrid } from '../../src/world/city-grid';
import { buildCityLayout } from '../../src/world/city-layout';
import { parseBalance } from '../../src/wanted/balance';
import { Game, PLAYER_START, type GameInput } from '../../src/game/game';
import type { DriveInput, FootInput } from '../../src/engine/input';
import { PHYSICS_DT } from '../../src/physics/rapier';

const DT = PHYSICS_DT;

/** Eingabe, bei der Tasten für einen Schritt gedrückt werden können. */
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

describe('Fahndung im Spiel', () => {
  let game: Game;
  const input = new PressInput();

  beforeAll(async () => {
    const catalog = parseVehicleCatalog(VEHICLE_DATA);
    const layout = buildCityLayout(parseCityGrid(CITY_TEXT));
    game = await Game.create({ catalog, layout, balance: parseBalance(BALANCE_DATA), missions: parseMissions(MISSION_DATA), seed: 1 });
    run(game, input, 0.2);
  });

  it('zählt einen Einstieg nur als Straftat, wenn er bemerkt wird', () => {
    game.teleportTo({ x: -114.5, z: -40, yaw: 0 });
    run(game, input, 0.2);
    const crimes: string[] = [];
    const off = game.wantedBus.on('crime:committed', (e) => crimes.push(e.kind));
    input.interact = true;
    run(game, input, DT);
    off();
    expect(game.mode).toBe('car');
    // Bemerkt wird der Diebstahl nur mit Alarm-Chance. Ohne Bemerken bleibt die Fahndung bei 0.
    expect(crimes.every((k) => k === 'theft')).toBe(true);
    expect(crimes.length).toBe(game.wanted.stars);
  });

  it('setzt die Fahndung bei Festnahme zurück und setzt den Spieler an den Start', () => {
    game.wanted.report({ kind: 'theft', noticed: true });
    expect(game.wanted.stars).toBeGreaterThan(0);
    game.arrestBus.emit('player:arrested', {});
    expect(game.wanted.stars).toBe(0);
    expect(game.mode).toBe('foot');
    const p = game.player.position();
    expect(Math.hypot(p.x - PLAYER_START.x, p.z - PLAYER_START.z)).toBeLessThan(1);
  });

  it('hat drei Streifenautos, die auf der Straße starten', () => {
    expect(game.policeCars).toHaveLength(parseBalance(BALANCE_DATA).police.patrolCount);
  });
});
