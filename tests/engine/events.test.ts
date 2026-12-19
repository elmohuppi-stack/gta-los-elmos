import { describe, it, expect } from 'vitest';
import { EventBus } from '../../src/engine/events';

interface Events {
  ping: { n: number };
  done: Record<string, never>;
}

describe('Ereignisbus', () => {
  it('liefert Nutzdaten an alle Zuhörer in Anmeldereihenfolge', () => {
    const bus = new EventBus<Events>();
    const seen: string[] = [];
    bus.on('ping', (p) => seen.push(`a${p.n}`));
    bus.on('ping', (p) => seen.push(`b${p.n}`));
    bus.emit('ping', { n: 1 });
    expect(seen).toEqual(['a1', 'b1']);
  });

  it('meldet einen Zuhörer über die zurückgegebene Funktion ab', () => {
    const bus = new EventBus<Events>();
    let count = 0;
    const off = bus.on('done', () => count++);
    bus.emit('done', {});
    off();
    bus.emit('done', {});
    expect(count).toBe(1);
  });

  it('ignoriert Ereignisse ohne Zuhörer', () => {
    const bus = new EventBus<Events>();
    expect(() => bus.emit('ping', { n: 2 })).not.toThrow();
  });
});
