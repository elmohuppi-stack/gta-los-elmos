import type { RAPIER } from '../physics/rapier';
import type { DriveInput } from '../engine/input';

/** Startposition und Blickrichtung. yaw = 0 bedeutet Fahrtrichtung +z. */
export interface Spawn {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/**
 * Gemeinsame Schnittstelle für beide Fahrzeug-Varianten, damit der Spike
 * unabhängig vom Modell gemessen und gerendert werden kann.
 */
export interface VehicleDriver {
  readonly variant: 'raycast' | 'arcade';
  readonly body: RAPIER.RigidBody;
  /** Ein Simulationsschritt. Muss vor world.step() aufgerufen werden. */
  step(input: DriveInput, dt: number): void;
  /** Horizontale Geschwindigkeit in km/h (Betrag). */
  speedKmh(): number;
  reset(spawn: Spawn): void;
}
