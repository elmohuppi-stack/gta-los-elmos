/**
 * Fester Simulationstakt mit Akkumulator.
 *
 * Die Simulation (Physik, Logik) läuft immer mit `dt` Sekunden pro Schritt,
 * unabhängig von der Bildrate. Das Rendering erhält `alpha` (0..1), den Anteil
 * des nächsten Schritts, der bereits vergangen ist.
 *
 * Ein einzelnes Bild darf höchstens `maxFrameSeconds` zur Simulation beitragen.
 * Das verhindert, dass nach einem Tab-Wechsel hunderte Schritte auf einmal laufen.
 */
export class FixedStepLoop {
  private accumulator = 0;
  private lastMs: number | undefined;
  private stepCount = 0;

  constructor(
    readonly dt: number,
    private readonly update: (dt: number) => void,
    private readonly render: (alpha: number) => void,
    private readonly maxFrameSeconds = 0.1,
  ) {}

  /** Setzt den Zustand zurück, z. B. nach Pause oder Tab-Wechsel. */
  reset(): void {
    this.accumulator = 0;
    this.lastMs = undefined;
  }

  /** Verarbeitet einen Bildrahmen. Gibt die Zahl der Simulationsschritte zurück. */
  frame(nowMs: number): number {
    if (this.lastMs === undefined) {
      this.lastMs = nowMs;
    }
    const frameSeconds = Math.min((nowMs - this.lastMs) / 1000, this.maxFrameSeconds);
    this.lastMs = nowMs;
    this.accumulator += Math.max(0, frameSeconds);

    let steps = 0;
    while (this.accumulator >= this.dt) {
      this.update(this.dt);
      this.accumulator -= this.dt;
      this.stepCount++;
      steps++;
    }

    this.render(this.accumulator / this.dt);
    return steps;
  }

  get totalSteps(): number {
    return this.stepCount;
  }
}
