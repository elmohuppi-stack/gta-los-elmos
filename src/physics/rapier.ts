import RAPIER from '@dimforge/rapier3d-compat';

/** Simulationstakt der Physik in Sekunden. Muss zum FixedStepLoop passen. */
export const PHYSICS_DT = 1 / 60;

let initPromise: Promise<void> | undefined;

/** Lädt die WebAssembly-Engine genau einmal. Funktioniert im Browser und in Node. */
export function initRapier(): Promise<void> {
  initPromise ??= RAPIER.init();
  return initPromise;
}

/** Erzeugt eine Welt mit Erdanziehung und festem Zeitschritt. */
export async function createPhysicsWorld(): Promise<RAPIER.World> {
  await initRapier();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = PHYSICS_DT;
  return world;
}

export { RAPIER };
