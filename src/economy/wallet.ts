/**
 * Bargeld des Spielers. Ohne `three`, damit es in Node testbar bleibt (CLAUDE.md, Regel 3).
 */

/**
 * Abzug bei einer Festnahme: ein Anteil des Bargelds, aber mindestens `minimum`.
 * Mehr als das Bargeld kann nicht abgezogen werden, und das Bargeld wird nie negativ.
 */
export function arrestPenalty(money: number, percent: number, minimum: number): number {
  if (money <= 0) return 0;
  const share = Math.round(money * percent);
  return Math.min(money, Math.max(minimum, share));
}

export class Wallet {
  private amount: number;

  constructor(startMoney: number) {
    this.amount = startMoney;
  }

  get money(): number {
    return this.amount;
  }

  /** Zahlt einen Betrag ein. Negative Beträge werden abgelehnt. */
  add(amount: number): void {
    if (!(amount >= 0)) throw new Error(`Einzahlung muss ≥ 0 sein, war ${amount}.`);
    this.amount += amount;
  }

  /** Zieht höchstens den Betrag ab, den es gibt. Gibt zurück, was tatsächlich abgezogen wurde. */
  deduct(amount: number): number {
    if (!(amount >= 0)) throw new Error(`Abzug muss ≥ 0 sein, war ${amount}.`);
    const taken = Math.min(this.amount, amount);
    this.amount -= taken;
    return taken;
  }
}
