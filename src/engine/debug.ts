export interface DebugStats {
  variant: string;
  speedKmh: number;
  steps: number;
  bodies: number;
  drawCalls: number;
  triangles: number;
}

/** Textanzeige für Bildrate, Draw Calls, Dreiecke und Fahrzeugwerte. Wird mit F3 ein- und ausgeblendet. */
export class DebugOverlay {
  private frames = 0;
  private lastSample = 0;
  private fps = 0;

  constructor(private readonly el: HTMLElement) {}

  get visible(): boolean {
    return !this.el.hidden;
  }

  toggle(): void {
    this.el.hidden = !this.el.hidden;
  }

  /** Wird einmal pro Bildrahmen aufgerufen. Die Anzeige aktualisiert sich alle 250 ms. */
  update(nowMs: number, stats: DebugStats): void {
    this.frames++;
    if (nowMs - this.lastSample >= 250) {
      this.fps = (this.frames * 1000) / (nowMs - this.lastSample || 1);
      this.frames = 0;
      this.lastSample = nowMs;
    }
    if (this.el.hidden) return;
    this.el.textContent = [
      `FPS          ${this.fps.toFixed(0)}`,
      `Variante     ${stats.variant}`,
      `Tempo        ${stats.speedKmh.toFixed(1)} km/h`,
      `Schritte     ${stats.steps}`,
      `Körper       ${stats.bodies}`,
      `Draw Calls   ${stats.drawCalls}`,
      `Dreiecke     ${stats.triangles}`,
    ].join('\n');
  }
}
