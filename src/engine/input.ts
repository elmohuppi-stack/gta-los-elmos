/** Eingabe zu Fuß. Alle Werte sind normalisiert. */
export interface FootInput {
  /** -1 (zurück) .. +1 (vor) */
  forward: number;
  /** -1 (links) .. +1 (rechts) */
  strafe: number;
  run: boolean;
}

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
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyR', 'KeyT', 'KeyE', 'F3', 'ShiftLeft', 'ShiftRight',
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
  private interactPressed = false;
  private jumpPressed = false;
  private lookX = 0;
  private lookY = 0;

  constructor(target: Window) {
    target.addEventListener('keydown', (e) => {
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.down.add(e.code);
      if (e.code === 'KeyR') this.resetPressed = true;
      if (e.code === 'F3') this.debugPressed = true;
      if (e.code === 'KeyT') this.variantPressed = true;
      if (e.code === 'KeyE') this.interactPressed = true;
      if (e.code === 'Space') this.jumpPressed = true;
    });
    target.addEventListener('keyup', (e) => this.down.delete(e.code));
    target.addEventListener('blur', () => this.down.clear());
    // Mausbewegung zählt nur bei gesperrtem Mauszeiger (Pointer Lock), sonst bewegt sie nur den Cursor.
    target.addEventListener('mousemove', (e) => {
      if (!target.document.pointerLockElement) return;
      this.lookX += e.movementX;
      this.lookY += e.movementY;
    });
  }

  /** Eingabe zu Fuß: W/S vor und zurück, A/D seitlich, Shift zum Rennen. */
  footSnapshot(): FootInput {
    const has = (...codes: string[]) => codes.some((c) => this.down.has(c));
    const forward = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0);
    const strafe = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0);
    return { forward, strafe, run: has('ShiftLeft', 'ShiftRight') };
  }

  /** Mausbewegung seit dem letzten Aufruf, in Pixeln. */
  consumeLook(): { x: number; y: number } {
    const look = { x: this.lookX, y: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return look;
  }

  /** true, wenn E seit dem letzten Aufruf gedrückt wurde (ein- und aussteigen). */
  consumeInteract(): boolean {
    const v = this.interactPressed;
    this.interactPressed = false;
    return v;
  }

  /** true, wenn Leertaste seit dem letzten Aufruf gedrückt wurde (springen). */
  consumeJump(): boolean {
    const v = this.jumpPressed;
    this.jumpPressed = false;
    return v;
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
