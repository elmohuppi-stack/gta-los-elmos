import GUI from 'lil-gui';
import { createPhysicsWorld, PHYSICS_DT } from './physics/rapier';
import { addTrackColliders } from './physics/track';
import { FixedStepLoop } from './engine/fixed-step-loop';
import { KeyboardInput } from './engine/input';
import { DebugOverlay } from './engine/debug';
import { createSpikeVehicle, type SpikeVariant } from './vehicles/create';
import { SPIKE_ARCADE, SPIKE_RAYCAST } from './vehicles/params';
import type { Spawn } from './vehicles/driver';
import { createView } from './render/scene';
import { parseCityGrid } from './world/city-grid';
import { buildCityLayout } from './world/city-layout';
import CITY_TEXT from '../data/city.txt?raw';

const SPAWN: Spawn = { x: 0, y: 1.2, z: -80, yaw: 0 };
/** Startpunkt in der Stadt: auf der Straße ganz links (Spalte x = 0), Blick nach +z. */
const CITY_SPAWN: Spawn = { x: -120, y: 1.2, z: -100, yaw: 0 };

async function main(): Promise<void> {
  const url = new URL(window.location.href);
  const variant: SpikeVariant = url.searchParams.get('variant') === 'arcade' ? 'arcade' : 'raycast';
  // ?city=1 zeigt die Stadt aus data/city.txt statt der Testfläche.
  const cityMode = url.searchParams.get('city') === '1';
  const spawn = cityMode ? CITY_SPAWN : SPAWN;

  const world = await createPhysicsWorld();
  addTrackColliders(world);
  const vehicle = createSpikeVehicle(variant, world, spawn);

  const city = cityMode ? buildCityLayout(parseCityGrid(CITY_TEXT)) : undefined;
  const view = createView(document.body, variant, city);
  view.resize();
  window.addEventListener('resize', () => view.resize());

  const input = new KeyboardInput(window);
  const debug = new DebugOverlay(document.getElementById('debug')!);
  const hud = document.getElementById('hud')!;
  const startScreen = document.getElementById('start')!;
  hud.hidden = false;

  let steps = 0;
  let paused = true;

  const loop = new FixedStepLoop(
    PHYSICS_DT,
    (dt) => {
      if (input.consumeReset()) vehicle.reset(spawn);
      vehicle.step(input.snapshot(), dt);
      world.step();
      steps++;
    },
    () => {
      view.sync(vehicle);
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
  });

  // Entwicklungswerkzeug: Werte live ändern. Nur im Dev-Modus.
  if (import.meta.env.DEV) {
    const gui = new GUI({ title: 'Spike-Werte (nur Dev)' });
    gui
      .add({ variant }, 'variant', ['raycast', 'arcade'])
      .name('Variante')
      .onChange((v: SpikeVariant) => {
        url.searchParams.set('variant', v);
        window.location.href = url.toString();
      });
    const a = gui.addFolder('A: Raycast');
    a.add(SPIKE_RAYCAST, 'engineForcePerWheel', 0, 6000, 50);
    a.add(SPIKE_RAYCAST, 'brakeForcePerWheel', 0, 8000, 100);
    a.add(SPIKE_RAYCAST, 'handbrakeForcePerWheel', 0, 10000, 100);
    a.add(SPIKE_RAYCAST, 'maxSteerRad', 0, 0.8, 0.01);
    a.add(SPIKE_RAYCAST, 'maxSpeedKmh', 40, 260, 5);
    const b = gui.addFolder('B: Arcade');
    b.add(SPIKE_ARCADE, 'accelMps2', 0.5, 8, 0.1);
    b.add(SPIKE_ARCADE, 'brakeMps2', 2, 20, 0.5);
    b.add(SPIKE_ARCADE, 'maxYawRateRad', 0.2, 3, 0.05);
    b.add(SPIKE_ARCADE, 'maxSpeedKmh', 40, 260, 5);
    gui.close();

    (window as unknown as { smallCityDebug: unknown }).smallCityDebug = {
      vehicle,
      world,
      reset: () => vehicle.reset(spawn),
      steps: () => steps,
    };
  }

  function frame(now: number): void {
    if (input.consumeDebugToggle()) debug.toggle();
    if (input.consumeVariantToggle()) {
      // Spike: T wechselt die Variante. Einfachster sicherer Weg ist ein Neuladen mit anderem Parameter.
      url.searchParams.set('variant', variant === 'arcade' ? 'raycast' : 'arcade');
      window.location.href = url.toString();
    }
    if (!paused) {
      loop.frame(now);
    } else {
      view.sync(vehicle);
      view.render();
    }
    debug.update(now, {
      variant,
      speedKmh: vehicle.speedKmh(),
      steps,
      bodies: world.bodies.len(),
      drawCalls: view.renderer.info.render.calls,
      triangles: view.renderer.info.render.triangles,
    });
    const speed = vehicle.speedKmh().toFixed(0);
    hud.textContent = `${speed} km/h · ${variant === 'arcade' ? 'B · Arcade' : 'A · Raycast'} · T: wechseln`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main().catch((err) => {
  console.error(err);
  const el = document.getElementById('start');
  if (el) el.innerHTML = `<div class="panel"><h1>Fehler</h1><p>${String(err)}</p></div>`;
});
