import { describe, it, expect } from 'vitest';
import { Wallet, arrestPenalty } from '../../src/economy/wallet';

describe('Bargeld', () => {
  it('zieht bei Festnahme den Anteil ab, mindestens das Minimum', () => {
    // 10 % von 2.000 $ sind 200 $, das liegt über dem Minimum von 100 $.
    expect(arrestPenalty(2000, 0.1, 100)).toBe(200);
    // 10 % von 500 $ sind 50 $, das Minimum von 100 $ gilt.
    expect(arrestPenalty(500, 0.1, 100)).toBe(100);
  });

  it('zieht nie mehr ab, als da ist', () => {
    expect(arrestPenalty(40, 0.1, 100)).toBe(40);
    expect(arrestPenalty(0, 0.1, 100)).toBe(0);
  });

  it('zahlt ein und zieht ab, höchstens das Vorhandene', () => {
    const w = new Wallet(2000);
    w.add(1200);
    expect(w.money).toBe(3200);
    expect(w.deduct(200)).toBe(200);
    expect(w.money).toBe(3000);
    const taken = w.deduct(5000);
    expect(taken).toBe(3000);
    expect(w.money).toBe(0);
  });

  it('lehnt negative Beträge ab', () => {
    const w = new Wallet(10);
    expect(() => w.add(-1)).toThrow();
    expect(() => w.deduct(-1)).toThrow();
  });
});
