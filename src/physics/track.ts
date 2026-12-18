import { RAPIER } from './rapier';

/**
 * Testfläche für den Fahrzeug-Spike.
 * Der Boden liegt bei y = 0 (Oberkante). Die Mauer steht bei z = 0 und ist quer zur Fahrtrichtung.
 * Das Fahrzeug fährt in +z-Richtung.
 */
export const TRACK = {
  groundHalfSize: 200,
  wallHalfX: 20,
  wallHalfY: 2,
  wallHalfZ: 0.5,
  wallCenterZ: 0,
} as const;

/** Fügt Boden und (optional) Mauer als feste Körper zur Welt hinzu. */
export function addTrackColliders(world: RAPIER.World, options: { wall?: boolean } = {}): void {
  const ground = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.5, 0));
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(TRACK.groundHalfSize, 0.5, TRACK.groundHalfSize),
    ground,
  );

  if (options.wall === false) return;
  const wall = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(0, TRACK.wallHalfY, TRACK.wallCenterZ),
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(TRACK.wallHalfX, TRACK.wallHalfY, TRACK.wallHalfZ),
    wall,
  );
}
