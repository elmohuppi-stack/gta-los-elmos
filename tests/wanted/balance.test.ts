import { describe, it, expect } from 'vitest';
import BALANCE_DATA from '../../data/balance.json';
import { BalanceError, parseBalance } from '../../src/wanted/balance';

describe('Fahndungswerte: data/balance.json', () => {
  it('lädt die Werte der Phase 2 mit 3 Sternen als Höchstwert', () => {
    const balance = parseBalance(BALANCE_DATA);
    expect(balance.wanted.maxStars).toBe(3);
    expect(balance.wanted.repeatCooldownS).toBe(10);
    expect(balance.arrest.durationS).toBe(3);
  });

  it('lehnt eine fehlende Zahl mit dem Feldnamen ab', () => {
    const data = structuredClone(BALANCE_DATA) as unknown as { wanted: Record<string, unknown> };
    delete data.wanted.decayDelayS;
    expect(() => parseBalance(data)).toThrow(/wanted\.decayDelayS/);
  });

  it('lehnt ein Höchstlevel unter 1 oder mit Komma ab', () => {
    const zero = structuredClone(BALANCE_DATA) as unknown as { wanted: Record<string, unknown> };
    zero.wanted.maxStars = 0;
    expect(() => parseBalance(zero)).toThrow(BalanceError);
    const fraction = structuredClone(BALANCE_DATA) as unknown as { wanted: Record<string, unknown> };
    fraction.wanted.maxStars = 2.5;
    expect(() => parseBalance(fraction)).toThrow(/maxStars/);
  });

  it('lehnt eine Chance über 1 ab', () => {
    const data = structuredClone(BALANCE_DATA) as unknown as { wanted: Record<string, unknown> };
    data.wanted.theftAlarmChance = 1.5;
    expect(() => parseBalance(data)).toThrow(/theftAlarmChance/);
  });
});
