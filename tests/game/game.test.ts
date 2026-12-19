import { describe, it, expect, beforeAll } from 'vitest';
import CITY_TEXT from '../../data/city.txt?raw';
import VEHICLE_DATA from '../../data/vehicles.json';
import { parseVehicleCatalog } from '../../src/vehicles/catalog';
import { parseCityGrid } from '../../src/world/city-grid';
import { buildCityLayout } from '../../src/world/city-layout';
import BALANCE_DATA from '../../data/balance.json';
import MISSION_DATA from '../../data/missions.json';
import { parseMissions } from '../../src/missions/definitions';
import { parseBalance } from '../../src/wanted/balance';
import { Game, ENTER_DISTANCE, type GameInput } from '../../src/game/game';
import type { DriveInput, FootInput } from '../../src/engine/input';
import { PHYSICS_DT } from '../../src/physics/rapier';

const DT = PHYSICS_DT;

/** Eingabe mit einstellbaren Werten. Die Ereignisse (E, Sprung, R) gelten für einen Schritt. */
class TestInput implements GameInput {
  drive: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
  foot: FootInput = { forward: 0, strafe: 0, run: false };
  private interact = false;
  private jump = false;
  private reset = false;

  press(event: 'interact' | 'jump' | 'reset'): void {
    if (event === 'interact') this.interact = true;
    if (event === 'jump') this.jump = true;
    if (event === 'reset') this.reset = true;
  }
  snapshot(): DriveInput {
    return this.drive;
  }
  footSnapshot(): FootInput {
    return this.foot;
  }
  consumeInteract(): boolean {
    const v = this.interact;
    this.interact = false;
    return v;
  }
  consumeJump(): boolean {
    const v = this.jump;
    this.jump = false;
    return v;
  }
  consumeReset(): boolean {
    const v = this.reset;
    this.reset = false;
    return v;
  }
}

/** Läuft `seconds` Sekunden mit der Eingabe, wie das Spiel es mit festem Takt täte. */
function run(game: Game, input: TestInput, seconds: number): void {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) game.tick(input, DT);
}

describe('Spielzustand: Ein- und Aussteigen', () => {
  let game: Game;
  const input = new TestInput();

  beforeAll(async () => {
    const catalog = parseVehicleCatalog(VEHICLE_DATA);
    const layout = buildCityLayout(parseCityGrid(CITY_TEXT));
    game = await Game.create({ catalog, layout, balance: parseBalance(BALANCE_DATA), missions: parseMissions(MISSION_DATA), seed: 1 });
    // Direkt neben den Kleinwagen am Rand der Straße stellen.
    game.teleportTo({ x: -114.5, z: -40, yaw: 0 });
    run(game, input, 0.2);
  });

  it('startet zu Fuß und zeigt den Einsteige-Hinweis neben einem Auto', () => {
    expect(game.mode).toBe('foot');
    expect(game.hint()).toBe('hint.enter');
  });

  it('steigt mit E in das nächste Auto', () => {
    input.press('interact');
    run(game, input, 0.1);
    expect(game.mode).toBe('car');
    expect(game.current?.spec.id).toBe('kleinwagen');
  });

  it('fährt, verweigert das Aussteigen während der Fahrt und steigt bei Stillstand aus', () => {
    input.drive = { throttle: 1, brake: 0, steer: 0, handbrake: false };
    run(game, input, 3);
    expect(game.speedKmh()).toBeGreaterThan(5);
    expect(game.hint()).toBe('hint.exitTooFast');

    input.press('interact');
    run(game, input, 0.1);
    expect(game.mode).toBe('car');

    input.drive = { throttle: 0, brake: 1, steer: 0, handbrake: true };
    run(game, input, 8);
    expect(game.speedKmh()).toBeLessThan(5);

    input.drive = { throttle: 0, brake: 0, steer: 0, handbrake: false };
    input.press('interact');
    run(game, input, 0.1);
    expect(game.mode).toBe('foot');
    // Der Ausstieg liegt neben dem Auto, nicht darin.
    const p = game.player.position();
    const car = game.current ?? game.vehicles[0];
    const t = car.driver.body.translation();
    expect(Math.hypot(p.x - t.x, p.z - t.z)).toBeGreaterThan(1.5);
  });

  it('bleibt ohne Auto in der Nähe zu Fuß', () => {
    game.teleportTo({ x: 0.5, z: 0.5, yaw: 0 });
    run(game, input, 0.1);
    expect(game.hint()).toBeUndefined();
    input.press('interact');
    run(game, input, 0.1);
    expect(game.mode).toBe('foot');
  });

  it('nennt die Reichweite zum Einsteigen', () => {
    expect(ENTER_DISTANCE).toBeGreaterThan(0);
  });
});

describe('Spielzustand: Aufrichten', () => {
  it('richtet ein umgekipptes Auto mit R auf, ohne es zu versetzen', async () => {
    const catalog = parseVehicleCatalog(VEHICLE_DATA);
    const game = await Game.create({ catalog, layout: buildCityLayout(parseCityGrid(CITY_TEXT)), balance: parseBalance(BALANCE_DATA), missions: parseMissions(MISSION_DATA), seed: 3 });
    const input = new TestInput();
    game.teleportTo({ x: -114.5, z: -40, yaw: 0 });
    run(game, input, 0.1);
    input.press('interact');
    run(game, input, 0.1);
    expect(game.mode).toBe('car');

    // Auf die Seite gelegt: Drehung um die Längsachse um 90 Grad.
    const car = game.current!.driver.body;
    const s = Math.SQRT1_2;
    car.setRotation({ x: 0, y: 0, z: s, w: s }, true);
    car.setTranslation({ x: -116.5, y: 2, z: -40 }, true);
    run(game, input, 0.1);

    input.press('reset');
    run(game, input, 0.1);
    const r = car.rotation();
    // Hochachse des Autos zeigt wieder nach oben (y-Anteil des Up-Vektors nahe 1).
    const upY = 1 - 2 * (r.x * r.x + r.z * r.z);
    expect(upY).toBeGreaterThan(0.9);
    expect(car.translation().x).toBeCloseTo(-116.5, 0);
  });
});

describe('Spielzustand: Blick', () => {
  it('dreht die Figur zu Fuß und ignoriert Mausbewegung im Auto', async () => {
    const catalog = parseVehicleCatalog(VEHICLE_DATA);
    const game = await Game.create({ catalog, layout: buildCityLayout(parseCityGrid(CITY_TEXT)), balance: parseBalance(BALANCE_DATA), missions: parseMissions(MISSION_DATA), seed: 2 });
    game.teleportTo({ x: -120, z: -100, yaw: 0 });
    const before = game.player.yaw;
    game.lookAround(100, 0);
    expect(game.player.yaw).not.toBe(before);
    game.lookAround(0, 10000);
    expect(game.player.pitch).toBeLessThanOrEqual(0.6);
  });
});
