import GUI from 'lil-gui';
import VEHICLE_DATA from '../../data/vehicles.json';
import BALANCE_DATA from '../../data/balance.json';
import MISSION_DATA from '../../data/missions.json';
import { parseMissions } from '../missions/definitions';
import { parseBalance } from '../wanted/balance';
import CITY_TEXT from '../../data/city.txt?raw';
import { PHYSICS_DT } from '../physics/rapier';
import { FixedStepLoop } from '../engine/fixed-step-loop';
import { KeyboardInput } from '../engine/input';
import { DebugOverlay } from '../engine/debug';
import { parseVehicleCatalog } from '../vehicles/catalog';
import { parseCityGrid } from '../world/city-grid';
import { buildCityLayout } from '../world/city-layout';
import { streetSpotNearPlace } from '../world/city-spawns';
import { createGameView } from '../render/game-scene';
import { Game } from './game';
import { allTextKeys, text, type TextKey } from './texts';

/** Startet das Spiel: Welt bauen, Anzeige anschließen, Schleife laufen lassen. */
export async function startGame(): Promise<void> {
  const catalog = parseVehicleCatalog(VEHICLE_DATA);
  const layout = buildCityLayout(parseCityGrid(CITY_TEXT));

  // Startbildschirm aus den Texten, damit die Datei die einzige Quelle ist.
  setText('start-title', text('start.title'));
  setText('start-phase', text('start.phase'));
  setText('start-controls', text('start.controls'));
  setText('start-btn', text('start.button'));

  const balance = parseBalance(BALANCE_DATA);
  const game = await Game.create({ catalog, layout, balance, missions: parseMissions(MISSION_DATA) });
  const maxStars = balance.wanted.maxStars;
  const wantedEl = document.getElementById('wanted')!;
  const sightEl = document.getElementById('sight')!;
  const arrestEl = document.getElementById('arrest')!;
  const arrestBar = document.getElementById('arrest-bar')!;
  const arrestLabel = document.getElementById('arrest-label')!;
  const notice = document.getElementById('notice')!;
  arrestLabel.textContent = text('hud.arrest');
  const moneyEl = document.getElementById('money')!;
  const missionEl = document.getElementById('mission')!;
  // Nach einer Festnahme kurz einblenden, dann wieder ausblenden. Der Listener der Spielwelt
  // läuft vorher und setzt den Abzug.
  game.arrestBus.on('player:arrested', () => {
    notice.textContent = text('hud.arrested', { penalty: game.lastArrestPenalty.toLocaleString('de-DE') });
    notice.hidden = false;
    window.setTimeout(() => (notice.hidden = true), 2500);
  });
  const view = createGameView(document.body, game, layout);
  view.resize();
  window.addEventListener('resize', () => view.resize());

  const input = new KeyboardInput(window);
  const debug = new DebugOverlay(document.getElementById('debug')!);
  const hud = document.getElementById('hud')!;
  const hint = document.getElementById('hint')!;
  const startScreen = document.getElementById('start')!;
  hud.hidden = false;

  let paused = true;
  let steps = 0;
  let lastFrameMs: number | undefined;
  // Zeit seit dem letzten Bild, für die Darstellung (Schrittphase, Kamera). Nicht für die Physik.
  let renderDt = 0;

  const loop = new FixedStepLoop(
    PHYSICS_DT,
    (dt) => {
      game.tick(input, dt);
      steps++;
    },
    () => {
      view.sync(game, renderDt);
      view.render();
    },
  );

  // Bei Tab-Wechsel pausieren, damit die Physik nach der Rückkehr nicht springt.
  document.addEventListener('visibilitychange', () => {
    paused = document.hidden || startScreen.hidden === false;
    if (!paused) loop.reset();
  });

  document.getElementById('start-btn')!.addEventListener('click', () => {
    startScreen.hidden = true;
    paused = false;
    loop.reset();
    // Mauszeiger sperren, damit die Maus die Blickrichtung steuert.
    lockPointer();
  });
  document.body.addEventListener('click', () => {
    if (!startScreen.hidden) return;
    if (!document.pointerLockElement) lockPointer();
  });

  if (import.meta.env.DEV) setupDevTools(game, layout);

  function frame(now: number): void {
    if (input.consumeDebugToggle()) debug.toggle();
    const look = input.consumeLook();
    renderDt = lastFrameMs === undefined ? 0 : Math.min((now - lastFrameMs) / 1000, 0.1);
    lastFrameMs = now;
    if (!paused) {
      game.lookAround(look.x, look.y);
      loop.frame(now);
    } else {
      view.sync(game, 0);
      view.render();
    }

    const speed = game.speedKmh();
    hud.textContent = game.mode === 'foot'
      ? text('hud.onFoot')
      : `${text('hud.inCar', { vehicle: text(`vehicle.${game.current!.spec.id}` as TextKey) })} · ${text('hud.speed', { speed: speed.toFixed(0) })}`;

    moneyEl.textContent = text('hud.money', { money: Math.round(game.wallet.money).toLocaleString('de-DE') });
    const objective = game.missionObjective();
    missionEl.hidden = objective === undefined;
    if (objective) missionEl.textContent = text(objective.key, objective.vars);

    const stars = game.wanted.stars;
    wantedEl.hidden = stars === 0;
    wantedEl.textContent = text('wanted.stars', {
      stars: '★'.repeat(stars) + '☆'.repeat(maxStars - stars),
    });
    sightEl.hidden = stars === 0 || !game.report.sighted;
    sightEl.textContent = text('hud.sighted');
    const arrestProgress = game.arrest.progress();
    arrestEl.hidden = arrestProgress === 0;
    arrestBar.style.width = `${(arrestProgress * 100).toFixed(0)}%`;

    const hintKey = paused ? undefined : game.hint();
    hint.textContent = hintKey ? text(hintKey) : '';
    hint.hidden = !hintKey;

    debug.update(now, {
      variant: game.mode,
      speedKmh: speed,
      steps,
      bodies: game.world.bodies.len(),
      drawCalls: view.renderer.info.render.calls,
      triangles: view.renderer.info.render.triangles,
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/** Sperrt den Mauszeiger. Schlägt das fehl (z. B. in eingebetteten Fenstern), läuft das Spiel ohne Mausblick weiter. */
function lockPointer(): void {
  try {
    const result: unknown = document.body.requestPointerLock();
    if (result instanceof Promise) result.catch(() => undefined);
  } catch {
    // Ohne Pointer Lock bleibt die Maus ungenutzt, die Tasten funktionieren weiter.
  }
}

function setText(id: string, value: string): void {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

/** Entwicklungswerkzeuge: Teleport zu jedem Ort. Nur im Dev-Modus (CLAUDE.md, Regel 8). */
function setupDevTools(game: Game, layout: ReturnType<typeof buildCityLayout>): void {
  const gui = new GUI({ title: 'Entwicklung' });
  const names = layout.places.map((p) => `${text(`place.${p.kind}` as TextKey)} (${p.x}, ${p.y})`);
  const state = { ort: names[0] ?? '' };
  gui
    .add(state, 'ort', names)
    .name('Teleport zu Ort')
    .onChange((value: string) => {
      const index = names.indexOf(value);
      const place = layout.places[index];
      if (place) game.teleportTo(streetSpotNearPlace(place));
    });
  // Fahndung und Geld testen, ohne erst zu stehlen oder zu spielen.
  const cheats = { sterne: game.wanted.stars, geld: () => game.wallet.add(1000) };
  gui
    .add(cheats, 'sterne', 0, game.balance.wanted.maxStars, 1)
    .name('Sterne setzen')
    .onChange((value: number) => game.wanted.setStars(value));
  gui.add(cheats, 'geld').name('+1.000 $');
  gui.close();

  (window as unknown as { smallCityDebug: unknown }).smallCityDebug = {
    game,
    textKeys: allTextKeys,
  };
}
