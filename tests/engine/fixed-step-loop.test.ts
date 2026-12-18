import { describe, it, expect } from 'vitest';
import { FixedStepLoop } from '../../src/engine/fixed-step-loop';

describe('FixedStepLoop', () => {
  it('führt bei 60 Bildern pro Sekunde ungefähr 60 Schritte pro Sekunde aus', () => {
    let updates = 0;
    const loop = new FixedStepLoop(1 / 60, () => updates++, () => {});
    let now = 0;
    loop.frame(now);
    for (let i = 0; i < 60; i++) {
      now += 1000 / 60;
      loop.frame(now);
    }
    expect(updates).toBeGreaterThanOrEqual(59);
    expect(updates).toBeLessThanOrEqual(61);
  });

  it('begrenzt einen einzelnen großen Bildrahmen', () => {
    let updates = 0;
    const loop = new FixedStepLoop(1 / 60, () => updates++, () => {}, 0.1);
    loop.frame(0);
    loop.frame(10_000);
    expect(updates).toBeLessThanOrEqual(7);
  });

  it('liefert einen Interpolationsfaktor zwischen 0 und 1', () => {
    const alphas: number[] = [];
    const loop = new FixedStepLoop(1 / 60, () => {}, (a) => alphas.push(a));
    loop.frame(0);
    loop.frame(7);
    loop.frame(14);
    for (const a of alphas) {
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThan(1);
    }
  });
});
