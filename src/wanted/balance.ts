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

/** Werte der Streifen. Geschwindigkeiten in km/h, Abstände in m, Zeiten in s. */
export interface PoliceBalance {
  /** Anzahl Streifen, die immer auf ihren Routen fahren. */
  readonly patrolCount: number;
  /** Katalog-Fahrzeug, aus dem das Streifenauto gebaut wird. */
  readonly vehicleId: string;
  /** Lackfarbe des Streifenautos. */
  readonly color: string;
  readonly patrolKmh: number;
  readonly pursuitKmh: number;
  readonly sightDistanceM: number;
  readonly sightConeDeg: number;
  /** Abstand zwischen zwei Sichtprüfungen in s (Plan: höchstens 10-mal pro Sekunde). */
  readonly sightIntervalS: number;
  /** Vorausberechnung der Position des Spielers für die Verfolgung, in s. */
  readonly lookAheadS: number;
  /** Sekunden, die eine Streife zur letzten Position fährt, bevor sie zurückkehrt. */
  readonly searchS: number;
  readonly spawnMinDistanceM: number;
  readonly spawnMaxDistanceM: number;
  /** Höchstens so viele Streifen verfolgen gleichzeitig (1 Stern: 1, 2 und 3 Sterne: 2). */
  readonly maxPursuers: number;
  /** Abstand, ab dem eine Streife an einem Wegpunkt als angekommen gilt. */
  readonly waypointReachedM: number;
}

/** Geld. Beträge in $ (fiktive Währung), Anteile als Zahl von 0 bis 1. */
export interface EconomyBalance {
  readonly startMoney: number;
  /** Anteil des Bargelds, der bei einer Festnahme abgezogen wird. */
  readonly arrestPercent: number;
  /** Mindestbetrag des Abzugs bei einer Festnahme. */
  readonly arrestMinimum: number;
}

export interface Balance {
  readonly wanted: WantedBalance;
  readonly arrest: ArrestBalance;
  readonly police: PoliceBalance;
  readonly economy: EconomyBalance;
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

const POLICE_NUMBER_FIELDS = [
  'patrolCount',
  'patrolKmh',
  'pursuitKmh',
  'sightDistanceM',
  'sightConeDeg',
  'sightIntervalS',
  'lookAheadS',
  'searchS',
  'spawnMinDistanceM',
  'spawnMaxDistanceM',
  'maxPursuers',
  'waypointReachedM',
] as const;

/** Prüft die Fahndungswerte aus der JSON-Datei. Wirft mit Feldname bei Fehlern. */
export function parseBalance(data: unknown): Balance {
  if (
    !isRecord(data) ||
    !isRecord(data.wanted) ||
    !isRecord(data.arrest) ||
    !isRecord(data.police) ||
    !isRecord(data.economy)
  ) {
    throw new BalanceError('Erwartet die Abschnitte „wanted“, „arrest“, „police“ und „economy“.');
  }
  const economy = data.economy;
  if (!isFiniteNumber(economy.startMoney) || economy.startMoney < 0) {
    throw new BalanceError('economy.startMoney muss eine Zahl ≥ 0 sein.');
  }
  if (!isFiniteNumber(economy.arrestPercent) || economy.arrestPercent < 0 || economy.arrestPercent > 1) {
    throw new BalanceError('economy.arrestPercent muss zwischen 0 und 1 liegen.');
  }
  if (!isFiniteNumber(economy.arrestMinimum) || economy.arrestMinimum < 0) {
    throw new BalanceError('economy.arrestMinimum muss eine Zahl ≥ 0 sein.');
  }
  const wanted = data.wanted;
  const arrest = data.arrest;
  const police = data.police;
  for (const field of POLICE_NUMBER_FIELDS) {
    if (!isFiniteNumber(police[field]) || police[field] < 0) {
      throw new BalanceError(`police.${field} muss eine Zahl ≥ 0 sein.`);
    }
  }
  if (typeof police.vehicleId !== 'string' || typeof police.color !== 'string') {
    throw new BalanceError('police.vehicleId und police.color müssen Text sein.');
  }
  if (!((police.spawnMinDistanceM as number) < (police.spawnMaxDistanceM as number))) {
    throw new BalanceError('police.spawnMinDistanceM muss kleiner als spawnMaxDistanceM sein.');
  }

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
    police: {
      patrolCount: num(police, 'patrolCount'),
      vehicleId: police.vehicleId as string,
      color: police.color as string,
      patrolKmh: num(police, 'patrolKmh'),
      pursuitKmh: num(police, 'pursuitKmh'),
      sightDistanceM: num(police, 'sightDistanceM'),
      sightConeDeg: num(police, 'sightConeDeg'),
      sightIntervalS: num(police, 'sightIntervalS'),
      lookAheadS: num(police, 'lookAheadS'),
      searchS: num(police, 'searchS'),
      spawnMinDistanceM: num(police, 'spawnMinDistanceM'),
      spawnMaxDistanceM: num(police, 'spawnMaxDistanceM'),
      maxPursuers: num(police, 'maxPursuers'),
      waypointReachedM: num(police, 'waypointReachedM'),
    },
    economy: {
      startMoney: economy.startMoney,
      arrestPercent: economy.arrestPercent,
      arrestMinimum: economy.arrestMinimum,
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
