import type { RAPIER } from '../physics/rapier';
import type { Spawn, VehicleDriver } from './driver';
import { createArcadeVehicle } from './arcade-vehicle';
import { createRaycastVehicle } from './raycast-vehicle';
import { SPIKE_ARCADE, SPIKE_RAYCAST } from './params';

export type SpikeVariant = 'raycast' | 'arcade';

/** Erzeugt eine der beiden Spike-Varianten mit den Startwerten aus params.ts. */
export function createSpikeVehicle(
  variant: SpikeVariant,
  world: RAPIER.World,
  spawn: Spawn,
): VehicleDriver {
  return variant === 'raycast'
    ? createRaycastVehicle(world, spawn, SPIKE_RAYCAST)
    : createArcadeVehicle(world, spawn, SPIKE_ARCADE);
}
