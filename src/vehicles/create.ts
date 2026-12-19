import type { RAPIER } from '../physics/rapier';
import type { Spawn, VehicleDriver } from './driver';
import type { VehicleSpec } from './catalog';
import { createArcadeVehicle } from './arcade-vehicle';
import { createRaycastVehicle } from './raycast-vehicle';
import { CHASSIS, SPIKE_ARCADE, SPIKE_RAYCAST } from './params';

export type SpikeVariant = 'raycast' | 'arcade';

/** Der Spike-Wagen als Katalogeintrag, mit den Werten aus params.ts. */
const SPIKE_SPEC: VehicleSpec = {
  ...SPIKE_RAYCAST,
  id: 'spike',
  color: '#f2b134',
  mass: CHASSIS.mass,
  chassis: { hx: CHASSIS.hx, hy: CHASSIS.hy, hz: CHASSIS.hz },
  wheelTrack: 0.75,
  wheelBase: 1.5,
  durability: 100,
};

/** Erzeugt eine der beiden Spike-Varianten mit den Startwerten aus params.ts. */
export function createSpikeVehicle(
  variant: SpikeVariant,
  world: RAPIER.World,
  spawn: Spawn,
): VehicleDriver {
  return variant === 'raycast'
    ? createRaycastVehicle(world, spawn, SPIKE_SPEC)
    : createArcadeVehicle(world, spawn, SPIKE_ARCADE);
}
