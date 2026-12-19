/**
 * Missionswerte aus `data/missions.json`. Geprüft, bevor das Spiel sie nutzt. Ohne `three`.
 * Phase 2 hat genau einen festen Auftrag; das Framework mit mehreren Missionen kommt in Phase 4.
 */

export interface TheftMissionDef {
  readonly id: string;
  /** Art des Ortes, an dem der Auftraggeber steht (z. B. „garage“). */
  readonly giverKind: string;
  /** Art des Ortes, an den das Auto gebracht wird (z. B. „workshop“). */
  readonly deliveryKind: string;
  /** Katalog-Fahrzeug, das gestohlen werden soll. */
  readonly targetVehicleId: string;
  readonly rewardDollar: number;
  /** Radius um die Lieferstelle, in m. */
  readonly deliveryRadiusM: number;
  /** Das Auto muss dort höchstens so schnell sein (km/h). */
  readonly deliveryMaxKmh: number;
}

export interface MissionBalance {
  readonly theft: TheftMissionDef;
}

export class MissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MissionError';
  }
}

/** Prüft die Missionswerte. Wirft mit Feldname bei Fehlern. */
export function parseMissions(data: unknown): MissionBalance {
  if (!isRecord(data) || !isRecord(data.theft)) {
    throw new MissionError('Erwartet den Abschnitt „theft“.');
  }
  const t = data.theft;
  for (const field of ['id', 'giverKind', 'deliveryKind', 'targetVehicleId'] as const) {
    if (typeof t[field] !== 'string' || (t[field] as string).length === 0) {
      throw new MissionError(`theft.${field} muss ein nicht leerer Text sein.`);
    }
  }
  for (const field of ['rewardDollar', 'deliveryRadiusM', 'deliveryMaxKmh'] as const) {
    if (!isFiniteNumber(t[field]) || t[field] < 0) {
      throw new MissionError(`theft.${field} muss eine Zahl ≥ 0 sein.`);
    }
  }
  if ((t.deliveryRadiusM as number) <= 0) {
    throw new MissionError('theft.deliveryRadiusM muss größer als 0 sein.');
  }
  return {
    theft: {
      id: t.id as string,
      giverKind: t.giverKind as string,
      deliveryKind: t.deliveryKind as string,
      targetVehicleId: t.targetVehicleId as string,
      rewardDollar: t.rewardDollar as number,
      deliveryRadiusM: t.deliveryRadiusM as number,
      deliveryMaxKmh: t.deliveryMaxKmh as number,
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
