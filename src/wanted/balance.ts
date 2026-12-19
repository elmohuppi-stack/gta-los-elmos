/**
 * Fahndungswerte aus `data/balance.json`. Werte werden geprüft, bevor das Spiel sie nutzt.
 * Ohne `three` und ohne Physik, damit die Logik in Node testbar bleibt.
 */

export interface WantedBalance {
  /** Höchstes Fahndungslevel der aktuellen Phase. Phase 2: 3 Sterne. Phase 5: 5. */
  readonly maxStars: number;
  /** Sekunden, bis dieselbe Straftat erneut zählt. */
  readonly repeatCooldownS: number;
  /** Chance (0..1), dass ein Diebstahl ohne Sicht durch die Alarmanlage bemerkt wird. */
  readonly theftAlarmChance: number;
  /** Kollision mit einem Polizeifahrzeug zählt ab dieser Geschwindigkeit (km/h). */
  readonly policeCollisionMinKmh: number;
  /** Raserei ab dieser Geschwindigkeit (km/h). */
  readonly speedingThresholdKmh: number;
  /** Sekunden, die eine Streife Sicht haben muss, damit Raserei zählt. */
  readonly speedingSightS: number;
  /** Sekunden ohne Sicht, bevor der Stern-Abbau beginnt. */
  readonly decayDelayS: number;
  /** Sekunden je Stern beim Abbau außerhalb eines Verstecks. */
  readonly decayIntervalS: number;
  /** Sekunden je Stern beim Abbau im Versteck. */
  readonly hiddenDecayIntervalS: number;
}

export interface ArrestBalance {
  /** Sekunden, die die Bedingung erfüllt sein muss. */
  readonly durationS: number;
  /** Im Auto: höchstens so schnell (km/h). */
  readonly vehicleMaxKmh: number;
  /** Im Auto: höchstens so weit entfernt (m). */
  readonly vehicleMaxDistanceM: number;
  /** Zu Fuß: höchstens so weit entfernt (m), mit Sicht. */
  readonly footMaxDistanceM: number;
}

export interface Balance {
  readonly wanted: WantedBalance;
  readonly arrest: ArrestBalance;
}

export class BalanceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BalanceError';
  }
}

const WANTED_FIELDS = [
  'maxStars',
  'repeatCooldownS',
  'theftAlarmChance',
  'policeCollisionMinKmh',
  'speedingThresholdKmh',
  'speedingSightS',
  'decayDelayS',
  'decayIntervalS',
  'hiddenDecayIntervalS',
] as const;

const ARREST_FIELDS = ['durationS', 'vehicleMaxKmh', 'vehicleMaxDistanceM', 'footMaxDistanceM'] as const;

/** Prüft die Fahndungswerte aus der JSON-Datei. Wirft mit Feldname bei Fehlern. */
export function parseBalance(data: unknown): Balance {
  if (!isRecord(data) || !isRecord(data.wanted) || !isRecord(data.arrest)) {
    throw new BalanceError('Erwartet die Abschnitte „wanted“ und „arrest“.');
  }
  const wanted = data.wanted;
  const arrest = data.arrest;

  for (const field of WANTED_FIELDS) {
    const value = wanted[field];
    if (!isFiniteNumber(value) || value < 0) {
      throw new BalanceError(`wanted.${field} muss eine Zahl ≥ 0 sein.`);
    }
  }
  for (const field of ARREST_FIELDS) {
    const value = arrest[field];
    if (!isFiniteNumber(value) || value < 0) {
      throw new BalanceError(`arrest.${field} muss eine Zahl ≥ 0 sein.`);
    }
  }

  const num = (rec: Record<string, unknown>, field: string) => rec[field] as number;
  if (num(wanted, 'maxStars') < 1 || !Number.isInteger(num(wanted, 'maxStars'))) {
    throw new BalanceError('wanted.maxStars muss eine ganze Zahl ≥ 1 sein.');
  }
  if (num(wanted, 'theftAlarmChance') > 1) {
    throw new BalanceError('wanted.theftAlarmChance darf höchstens 1 sein.');
  }
  if (num(wanted, 'decayIntervalS') <= 0 || num(wanted, 'hiddenDecayIntervalS') <= 0) {
    throw new BalanceError('Die Abbau-Intervalle müssen größer als 0 sein.');
  }

  return {
    wanted: {
      maxStars: num(wanted, 'maxStars'),
      repeatCooldownS: num(wanted, 'repeatCooldownS'),
      theftAlarmChance: num(wanted, 'theftAlarmChance'),
      policeCollisionMinKmh: num(wanted, 'policeCollisionMinKmh'),
      speedingThresholdKmh: num(wanted, 'speedingThresholdKmh'),
      speedingSightS: num(wanted, 'speedingSightS'),
      decayDelayS: num(wanted, 'decayDelayS'),
      decayIntervalS: num(wanted, 'decayIntervalS'),
      hiddenDecayIntervalS: num(wanted, 'hiddenDecayIntervalS'),
    },
    arrest: {
      durationS: num(arrest, 'durationS'),
      vehicleMaxKmh: num(arrest, 'vehicleMaxKmh'),
      vehicleMaxDistanceM: num(arrest, 'vehicleMaxDistanceM'),
      footMaxDistanceM: num(arrest, 'footMaxDistanceM'),
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
