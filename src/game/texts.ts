import TEXTS_DATA from '../../data/texts.json';

/**
 * Texte aus `data/texts.json`. Schlüssel sind Punkt-getrennt, Platzhalter stehen in
 * geschweiften Klammern, z. B. „{speed} km/h“.
 */
const TEXTS: Readonly<Record<string, string>> = TEXTS_DATA;

export type TextKey = keyof typeof TEXTS_DATA;

/** Setzt einen Text zusammen und ersetzt die Platzhalter. Unbekannte Schlüssel zeigen den Schlüssel. */
export function text(key: TextKey, vars: Record<string, string | number> = {}): string {
  const template = TEXTS[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

/** Alle Schlüssel aus der Datei, für Prüfungen in den Tests. */
export function allTextKeys(): string[] {
  return Object.keys(TEXTS);
}

/** Alle Texte aus der Datei, für Prüfungen in den Tests. */
export function allTexts(): Readonly<Record<string, string>> {
  return TEXTS;
}
