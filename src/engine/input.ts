/** Eingabe für ein Fahrzeug. Alle Werte sind bereits normalisiert. */
export interface DriveInput {
  /** 0..1, Gas */
  throttle: number;
  /** 0..1, Bremse oder Rückwärtsgang-Wunsch */
  brake: number;
  /** -1 (links) .. +1 (rechts) */
  steer: number;
  handbrake: boolean;
}

const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyR', 'KeyT', 'F3',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
]);

/**
 * Tastatur-Eingabe über physische Tasten (`KeyboardEvent.code`),
 * damit Belegungen unabhängig vom Tastaturlayout (QWERTZ, QWERTY) funktionieren.
 */
export class KeyboardInput {
  private readonly down = new Set<string>();
  private resetPressed = false;
  private debugPressed = false;
  private variantPressed = false;

  constructor(target: Window) {
    target.addEventListener('keydown', (e) => {
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.down.add(e.code);
      if (e.code === 'KeyR') this.resetPressed = true;
      if (e.code === 'F3') this.debugPressed = true;
      if (e.code === 'KeyT') this.variantPressed = true;
    });
    target.addEventListener('keyup', (e) => this.down.delete(e.code));
    target.addEventListener('blur', () => this.down.clear());
  }

  snapshot(): DriveInput {
    const has = (...codes: string[]) => codes.some((c) => this.down.has(c));
    const throttle = has('KeyW', 'ArrowUp') ? 1 : 0;
    const brake = has('KeyS', 'ArrowDown') ? 1 : 0;
    const left = has('KeyA', 'ArrowLeft') ? 1 : 0;
    const right = has('KeyD', 'ArrowRight') ? 1 : 0;
    return {
      throttle,
      brake,
      steer: right - left,
      handbrake: has('Space'),
    };
  }

  /** Gibt true zurück, wenn R seit dem letzten Aufruf gedrückt wurde. */
  consumeReset(): boolean {
    const v = this.resetPressed;
    this.resetPressed = false;
    return v;
  }

  /** Gibt true zurück, wenn T seit dem letzten Aufruf gedrückt wurde (Spike: Variante wechseln). */
  consumeVariantToggle(): boolean {
    const v = this.variantPressed;
    this.variantPressed = false;
    return v;
  }

  /** Gibt true zurück, wenn F3 seit dem letzten Aufruf gedrückt wurde. */
  consumeDebugToggle(): boolean {
    const v = this.debugPressed;
    this.debugPressed = false;
    return v;
  }
}
