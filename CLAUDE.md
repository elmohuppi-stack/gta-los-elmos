# CLAUDE.md: Arbeitsregeln für Small City

Dieses Dokument gilt für alle, die Code in diesem Repository ändern, auch KI-Assistenten.
Konzept: `docs/02-vision.md`, Plan: `docs/03-plan.md`, Phasen: `docs/04-implementierungsphasen.md`.

## Befehle

| Zweck | Befehl |
|---|---|
| Entwicklungsserver | `npm run dev` |
| Typprüfung | `npm run typecheck` |
| Logik- und Physik-Tests | `npm test` |
| Bauen | `npm run build` |
| Browser-Test (nach Bauen) | `npx playwright install chromium` einmalig, dann `npm run test:e2e` |

## Architekturregeln

1. **Daten statt Code.** Stadt, Fahrzeuge, Missionen, Balancing und Texte liegen in `data/`, nicht fest im Code.
2. **Kommunikation über Ereignisse.** Systeme senden Ereignisse, sie rufen sich nicht direkt auf.
3. **Logik ohne Rendering.** Fahndung, Wirtschaft, Schaden und Missionszustände importieren kein `three`. So bleiben sie in Node testbar.
4. **Fester Simulationstakt.** Physik und Logik laufen mit `PHYSICS_DT` (1/60 s) über `FixedStepLoop`. Das Rendering liest nur den Zustand.
5. **Eingabe über physische Tasten.** `KeyboardEvent.code`, nie `key`.
6. **Keine Abhängigkeit ohne Lizenzprüfung.** Neue Pakete: Lizenz prüfen, in `LICENSES.md` eintragen. Nur Lizenzen, die mit GPL-3.0 vereinbar sind.
7. **Assets nur kostenfrei.** Jede Quelle in `LICENSES.md` mit erlaubter Lizenz (siehe `docs/03-plan.md`, Abschnitt 11.3).
8. **Entwicklungswerkzeuge nur im Dev-Modus.** Tuning-Panel, Debug-Befehle und Overlays hinter `import.meta.env.DEV` oder F3.

## Spike-Ergebnis (Phase 0)

Das Fahrzeugmodell ist Variante A (Raycast, `src/vehicles/raycast-vehicle.ts`), gewählt nach Browser-Test. Begründung in `docs/03-plan.md`, Abschnitt 7.2.
Haftung (4) und Lenkung sind die empfindlichen Stellschrauben. Variante B (Arcade, `src/vehicles/arcade-vehicle.ts`) bleibt als Rückfall im Code.

## Definition of Done

Eine Änderung ist fertig, wenn:

- `npm run typecheck`, `npm test` und `npm run build` ohne Fehler laufen,
- neue Logik einen Test hat,
- keine neuen Abhängigkeiten ohne Lizenzeintrag sind,
- der Commit klein ist und genau eine Sache ändert,
- betroffene Dokumente (Plan, Phasen) aktualisiert sind.

## Kommentare und Sprache

- Code-Kommentare und Dokumente auf Deutsch. Bezeichner auf Englisch.
- Kommentare erklären das Warum, nicht das Was.
