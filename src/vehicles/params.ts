/**
 * Fahrzeugparameter. Alle Werte sind Startwerte für den Fahrzeug-Spike (Phase 0)
 * und werden später nach `data/vehicles.json` ausgelagert.
 */

/** Maße des Chassis in Metern (Halbachsen) und Masse in kg. */
export const CHASSIS = { hx: 0.9, hy: 0.4, hz: 2.1, mass: 1200 } as const;

/** Dichte, damit der Quader die gewünschte Masse hat (Volumen = 8 * hx * hy * hz). */
export const CHASSIS_DENSITY = CHASSIS.mass / (8 * CHASSIS.hx * CHASSIS.hy * CHASSIS.hz);

/** Variante A: Rapier-Raycast-Fahrzeug. */
export interface RaycastTuning {
  maxSpeedKmh: number;
  maxSteerRad: number;
  /** N pro angetriebenem Rad bei Vollgas (Hinterachse). */
  engineForcePerWheel: number;
  /** N pro Rad bei Bremse. */
  brakeForcePerWheel: number;
  /** Zusätzliche Bremskraft pro Hinterrad bei Handbremse. */
  handbrakeForcePerWheel: number;
  suspensionStiffness: number;
  frictionSlip: number;
}

/** Variante B: eigenes Arcade-Modell, Rapier nur für Kollisionen. */
export interface ArcadeTuning {
  maxSpeedKmh: number;
  /** m/s², Beschleunigung bei Vollgas (nimmt zur Höchstgeschwindigkeit hin ab). */
  accelMps2: number;
  /** m/s², Bremsverzögerung. */
  brakeMps2: number;
  /** m/s², Rollverzögerung ohne Gas. */
  coastDecelMps2: number;
  /** rad/s, maximale Drehgeschwindigkeit bei Lenkeinschlag voll (ab 10 m/s). */
  maxYawRateRad: number;
}

export const SPIKE_RAYCAST: RaycastTuning = {
  maxSpeedKmh: 140,
  maxSteerRad: 0.5,
  engineForcePerWheel: 2000,
  brakeForcePerWheel: 3000,
  handbrakeForcePerWheel: 4000,
  suspensionStiffness: 24,
  frictionSlip: 4,
};

export const SPIKE_ARCADE: ArcadeTuning = {
  maxSpeedKmh: 140,
  accelMps2: 3.0,
  brakeMps2: 9,
  coastDecelMps2: 1.5,
  maxYawRateRad: 1.2,
};
