import type { EventBus } from '../engine/events';
import type { TheftMissionDef } from './definitions';

/**
 * Stufen des Diebstahl-Auftrags. `offer`: beim Auftraggeber annehmen. `steal`: das Zielauto
 * finden und einsteigen. `deliver`: zur Lieferstelle fahren und dort anhalten.
 */
export type TheftStage = 'offer' | 'steal' | 'deliver' | 'done' | 'failed';

export interface MissionEvents {
  'mission:started': { id: string };
  'mission:completed': { id: string; reward: number };
  'mission:failed': { id: string; reason: 'arrest' };
}

/**
 * Zustandsautomat des festen Auftrags (Plan Abschnitt 9.1). Er kennt keine Physik: das Spiel
 * meldet, wann der Spieler einsteigt und wo das Zielauto steht.
 */
export class TheftMission {
  private current: TheftStage = 'offer';

  constructor(
    readonly def: TheftMissionDef,
    private readonly bus: EventBus<MissionEvents>,
  ) {}

  get stage(): TheftStage {
    return this.current;
  }

  /** Auftrag annehmen. Wirkt nur im Angebot. */
  accept(): boolean {
    if (this.current !== 'offer') return false;
    this.current = 'steal';
    this.bus.emit('mission:started', { id: this.def.id });
    return true;
  }

  /** Der Spieler steigt in ein Auto. Ist es das Zielauto, beginnt die Lieferung. */
  enteredVehicle(isTarget: boolean): void {
    if (this.current === 'steal' && isTarget) this.current = 'deliver';
  }

  /**
   * Ein Schritt in der Lieferphase. `distanceM` ist der Abstand des Zielautos zur Lieferstelle,
   * `speedKmh` seine Geschwindigkeit. Steht es nah genug und langsam genug, ist der Auftrag erledigt.
   */
  update(distanceM: number, speedKmh: number): void {
    if (this.current !== 'deliver') return;
    if (distanceM <= this.def.deliveryRadiusM && speedKmh <= this.def.deliveryMaxKmh) {
      this.current = 'done';
      this.bus.emit('mission:completed', { id: this.def.id, reward: this.def.rewardDollar });
    }
  }

  /** Festnahme: ein laufender Auftrag ist fehlgeschlagen. Gibt true zurück, wenn es einen gab. */
  failByArrest(): boolean {
    if (this.current !== 'steal' && this.current !== 'deliver') return false;
    this.current = 'failed';
    this.bus.emit('mission:failed', { id: this.def.id, reason: 'arrest' });
    return true;
  }
}
