/**
 * Einfacher, typisierter Ereignisbus. Systeme senden Ereignisse, sie rufen sich nicht direkt
 * auf (CLAUDE.md, Regel 2). Der Bus kennt die Systeme nicht, nur die Namen und Nutzdaten.
 */
/** Zuordnung von Ereignisnamen zu Nutzdaten, z. B. { 'crime:committed': { kind: string } }. */
export class EventBus<Events extends object> {
  private readonly handlers = new Map<keyof Events, Set<(payload: never) => void>>();

  /** Meldet einen Zuhörer an. Liefert eine Funktion, die ihn wieder abmeldet. */
  on<K extends keyof Events>(type: K, handler: (payload: Events[K]) => void): () => void {
    let set = this.handlers.get(type);
    if (!set) {
      set = new Set();
      this.handlers.set(type, set);
    }
    const stored = handler as (payload: never) => void;
    set.add(stored);
    return () => {
      this.handlers.get(type)?.delete(stored);
    };
  }

  /** Sendet ein Ereignis an alle Zuhörer, in der Reihenfolge der Anmeldung. */
  emit<K extends keyof Events>(type: K, payload: Events[K]): void {
    const set = this.handlers.get(type);
    if (!set) return;
    for (const handler of [...set]) (handler as (p: Events[K]) => void)(payload);
  }
}
