# Implementierungsphasen: Small City

Stand: 2026-12-18 · Basis: `03-plan.md`

Jede Phase hat ein Ziel, Arbeitspakete und ein **Exit-Kriterium**. Eine Phase ist erst abgeschlossen, wenn das Exit-Kriterium erfüllt ist. Das Spiel ist nach jeder Phase spielbar, auch wenn es noch klein ist.

Die Phasen 0 bis 5 ersetzen die fünf Phasen aus der Spezifikation. Die Zuordnung steht am Ende des Dokuments.

---

## Übersicht

| Phase | Name | Ergebnis |
|---|---|---|
| 0 | Fundament | Technik läuft, Lizenzen geklärt, Performance gemessen |
| 1 | Spielbare Grundlage | Zu Fuß und im Auto durch die Stadt |
| 2 | Fahndung (Vertical Slice) | Polizei jagt den Spieler, Flucht ist möglich |
| 3 | MVP | Aufträge, Geld, Garage, Schaden, Speichern |
| 4 | Lebendige Stadt | Vier Viertel, Tag und Nacht, Zufallsereignisse, Fahndung bis 5 Sterne |
| 5 | Spieltiefe und Release | Story, Besitz, Balancing, Veröffentlichung |

Dauerthemen in jeder Phase stehen am Ende des Dokuments.

---

## Phase 0: Fundament

**Ziel:** Die Technik-Entscheidungen werden geprüft, bevor Inhalte entstehen.

### Arbeitspakete

- [ ] Projekt anlegen: Vite, TypeScript, Vitest, Git-Repository.
- [ ] Three.js-Szene mit Licht, Schatten und Kamera.
- [ ] Game-Loop mit festem Physik-Takt (60 Hz) und entkoppeltem Rendering.
- [ ] Tastatur-Eingabe mit Belegungsdatei.
- [ ] Rapier einbinden, Bodenplatte und ein Testwürfel mit Physik.
- [ ] Fahrzeugprototyp mit Raycast-Fahrzeugmodell: Gas, Bremse, Lenkung.
- [ ] Debug-Overlay: Bildrate, Draw Calls, Dreiecke, Physikobjekte.
- [ ] Lizenz-Audit: Asset-Quellen in `LICENSES.md` erfassen (Quelle, Lizenz, Weitergabe im Web erlaubt ja oder nein).
- [ ] Stil-Probe: ein Viertel-Ausschnitt mit Platzhaltern zeigt, ob die Beleuchtung passt.
- [ ] Performance-Messung: Ausgangswerte im Plan festhalten.

### Exit-Kriterium

- Das Testauto fährt auf der Testfläche, ohne durch den Boden zu fallen, und hält 60 FPS auf dem Referenzgerät.
- `LICENSES.md` existiert und enthält jede verwendete Quelle.
- Messwerte stehen in `03-plan.md`, Abschnitt 10.1 (Ist-Werte neben den Zielwerten).
- Die Schätzung für Phase 1 bis 3 ist nach den Messungen neu bewertet.

### Hinweise

- Hier entscheidet sich, ob die Fahrphysik taugt. Wenn das Fahrgefühl schlecht ist, wird vor Phase 1 nachjustiert.
- Assets werden in Phase 0 nur getestet, nicht ausgebaut.

---

## Phase 1: Spielbare Grundlage

**Ziel:** Man kann zu Fuß durch die Stadt gehen, ins Auto steigen und fahren.

### Arbeitspakete

- [ ] Stadt-Datenformat `data/city.json` mit 4 × 4 Blöcken und vier Vierteln.
- [ ] Builder: Straßen, Blöcke und Gebäude-Platzhalter aus den Daten erzeugen.
- [ ] Kollisionsgeometrie für Gebäude und Bordsteine.
- [ ] Spielfigur: Platzhalter-Modell, Laufen, Sprinten, Springen.
- [ ] Third-Person-Kamera mit Kollisionsprüfung (die Kamera bleibt nicht in Wänden hängen).
- [ ] Interaktion: Ein- und Aussteigen an Fahrzeugen.
- [ ] Erstes Fahrzeug (Kleinwagen) mit Fahrparametern aus `data/vehicles.json`.
- [ ] Kollision mit Umgebung, CCD für schnelle Fahrzeuge.
- [ ] Rücksetzen: Taste setzt ein umgekipptes Fahrzeug auf die Straße.
- [ ] Ampeln: 4–5 Ampelkreuzungen mit einfachem Zyklus.
- [ ] Entscheidung: Kreuzungsanzahl und Sprache der Oberfläche festlegen (siehe `03-plan.md`, Abschnitt 11).

### Exit-Kriterium

- Man kommt von der Spielfigur zum Auto, steigt ein und fährt durch alle vier Viertel.
- Auf einer 15-Minuten-Testrunde gibt es keine Blocker-Bugs (Hängenbleiben, Durchfallen, Kamera in Wänden).
- Der Kleinwagen fühlt sich von der Limousine und dem Sportwagen unterschiedlich an. Der Test wird mit zwei Fahrern notiert.

---

## Phase 2: Fahndung (Vertical Slice)

**Ziel:** Die Stadt reagiert auf den Spieler. Fahndung von 1 bis 3 Sternen funktioniert vollständig, Flucht ist möglich.

### Arbeitspakete

- [ ] Fahndungszustand: Sterne 0–3 mit Auslösern aus `03-plan.md`, Abschnitt 6.2.
- [ ] Ereignisbus: Straftaten senden `crime:committed`.
- [ ] Polizeistation spawnt Streifen nach Stern-Level, mit Mindestabstand (150 m) und Sichtfeld-Prüfung.
- [ ] Polizei-Zustandsautomat: Patrouille, Verfolgung, Suche, Rückkehr.
- [ ] Sichtprüfung: Abstand, Sichtlinie, Sichtkegel (Abschnitt 6.3).
- [ ] Sichtverlust: Suchmodus 20 s, Abklingen 1 Stern pro 15 s (Abschnitt 6.4).
- [ ] Versteck: Motor aus in Garage oder Gasse außerhalb der Sicht, schnelleres Abklingen.
- [ ] HUD: Sterne-Anzeige, Warnton bei Sichtkontakt.
- [ ] Sirenen und Motorgeräusch (erste Version der Audio-Schicht).
- [ ] Verkehr: Fahrzeuge auf festen Routen, maximal 15 aktiv in der Nähe.
- [ ] Passanten: maximal 20 aktiv, Ausweichen, Flucht bei Crash.
- [ ] Crash-Ereignis mit einfachem Schaden (Zustand 0–100 %, ohne Auswirkung auf Fahren; Auswirkung kommt in Phase 3).
- [ ] Fairness-Regeln: Polizei-Geschwindigkeit, keine Spawns vor dem Spieler (Abschnitt 6.5).
- [ ] Balance-Datei `data/balance.json` mit allen Fahndungswerten.

### Exit-Kriterium (Vertical Slice)

- Fahndung von 1 auf 3 Sterne ist spielbar, und die Polizei verliert den Spieler nach Flucht oder Versteck.
- In mindestens 10 Testläufen gelingt die Flucht bei 1–2 Sternen in 80 % der Fälle.
- Der Ablauf (Straftat, Reaktion, Flucht, Ende) ist in einem Video oder einer Notizreihe dokumentiert.
- Die Stimmen aus den Playtests sind notiert, und die offenen Punkte stehen als Liste im Repository.

### Hinweise

- Dies ist das größte Risiko des Projekts. Wenn die Fahndung nicht Spaß macht, wird die Konzeption vor Phase 3 überprüft.
- Die Polizei-KI bleibt einfach. Verhalten entsteht durch Zustände und Werte, nicht durch komplexe Pfadsuche.

---

## Phase 3: MVP

**Ziel:** Ein kompletter Spielzyklus: Aufträge, Geld, bessere Autos, Speichern.

### Arbeitspakete

- [ ] Missions-Framework: Zustände, Trigger, Belohnungen, Fehlschlag (Abschnitt 9.1).
- [ ] Missionstypen: Fahrzeugdiebstahl, Paketlieferung, Personentransport, Zeitrennen, Flucht (Abschnitt 9.2).
- [ ] Auftraggeber: ein NPC mit Missionsbrett, das die verfügbaren Aufträge zeigt.
- [ ] Wirtschaft: Konto, Einnahmen aus Missionen, Ausgaben für Autos und Reparaturen.
- [ ] Garage: mehrere Fahrzeuge besitzen, wechseln, Spawn an der Garage.
- [ ] Schadenssystem mit Auswirkung auf Lenkung, Griff und Höchstgeschwindigkeit (Abschnitt 7.2).
- [ ] Werkstatt: Reparatur gegen Geld.
- [ ] Minimap mit Wegpunkt-Marker für den aktiven Auftrag.
- [ ] Speichern in `localStorage` mit Versionsfeld und Backup (Abschnitt 10.4).
- [ ] Hauptmenü, Pause, Reset.

### Exit-Kriterium (MVP)

- Der Spieler kann einen Auftrag annehmen, erledigen, Geld verdienen, ein Auto kaufen, Fahndung erleben und entkommen. Das ist in einer Testrunde ohne Entwicklerhilfe möglich.
- Ein Spielstand überlebt Neuladen und Schließen des Browsers.
- Ein beschädigtes Auto zeigt die Auswirkung auf das Fahren und lässt sich in der Werkstatt reparieren.
- Alle Missionstypen sind mindestens einmal in einem Playtest gespielt.

---

## Phase 4: Lebendige Stadt

**Ziel:** Die Stadt wirkt größer und abwechslungsreicher, Fahndung wird heftiger.

### Arbeitspakete

- [ ] Vier Viertel mit eigenen Gebäudesets und Farbwelt (Abschnitt 5.1).
- [ ] Tag- und Nachtwechsel: Beleuchtung und Anzahl der Polizei abhängig von der Tageszeit.
- [ ] Zufallsereignisse (3–5 Typen): Auto-Diebstahl vor dem Spieler, Unfall an einer Kreuzung, Geldtransporter, Rennherausforderung. Jeder Typ mit Cooldown.
- [ ] Zwei bis drei Innenräume (Apartment, Werkstatt, ein Missionsgebäude). Übergang über Ladebildschirm oder Teleport.
- [ ] Geschäfte als Einkommen (einfache Version: passives Einkommen, Besitz kommt in Phase 5).
- [ ] Fahndung bis 5 Sterne: Straßensperren, Verstärkung. Helikopter optional.
- [ ] Gamepad-Unterstützung (optional, nur wenn Zeit bleibt).
- [ ] Performance-Pass: LOD, Instancing, Culling für Verkehr und Passanten.
- [ ] Chunk-Prüfung: nur wenn die Messungen es verlangen (siehe `01-spezifikation-review.md`, Punkt K6).

### Exit-Kriterium

- Eine Fünf-Minuten-Runde bietet mindestens drei verschiedene Situationen, die nicht nur aus Fahren bestehen.
- Das Performance-Budget aus `03-plan.md`, Abschnitt 10.1, wird in allen vier Vierteln eingehalten, auf dem Referenzgerät und dem schwächeren Gerät (mindestens 45 FPS).
- Tag- und Nachtwechsel verändert Polizeipräsenz und Aufträge, nachweisbar im Test.

---

## Phase 5: Spieltiefe und Release

**Ziel:** Ein vollständiges kleines Spiel, das man durchspielen kann und das öffentlich läuft.

### Arbeitspakete

- [ ] Story: 10–15 Missionen in einer Kette, mit Auftraggeber und 2–3 Figuren.
- [ ] Besitz: Wohnungen und Geschäfte kaufen, Einkommen aus Geschäften.
- [ ] Progression: Viertel und Garagen über Geld oder Story freischalten.
- [ ] Fahrzeugliste auf 10–15 Fahrzeuge ausbauen.
- [ ] Balancing: Preise, Fahndung, Verkehrsdichte aus den Playtests.
- [ ] Audio-Pass: Musik (lizenzierte oder eigene Stücke), Umgebung, Dialoge als Text.
- [ ] Einstellungen: Lautstärke, Tastenbelegung, Grafikstufe.
- [ ] Release-Build, Hosting-Entscheidung umsetzen (siehe `03-plan.md`, Abschnitt 11).
- [ ] Lizenz- und Datenschutzprüfung vor dem öffentlichen Hosting.
- [ ] Drei externe Tester, Rückmeldungen dokumentiert.

### Exit-Kriterium

- Die Story kann vom Anfang bis zum Ende durchgespielt werden.
- Keine offenen Blocker-Bugs in der Abnahme-Checkliste.
- Release-Build läuft in Chrome, Edge und Firefox.
- Lizenzen sind vollständig in `LICENSES.md` erfasst.

---

## Dauerthemen (jede Phase)

- **Tests:** Logik-Tests für neue Systeme (Vitest). Alle Tests laufen vor dem Abschluss einer Phase.
- **Playtest-Notizen:** Einmal pro Woche 15 Minuten spielen, Notizen mit Datum.
- **Lizenz-Log:** Jede neue Asset-Quelle sofort in `LICENSES.md` eintragen.
- **Performance:** Messung am Ende jeder Phase, Werte im Plan vermerken.
- **Changelog:** Kurze Liste, was sich geändert hat.
- **Dokumente:** `03-plan.md` und dieses Dokument aktualisieren, wenn sich Entscheidungen ändern.

---

## Zuordnung zur Spezifikation

| Spezifikation | Hier |
|---|---|
| Phase 1: Spielbare Grundlage | Phase 0 und Phase 1 |
| Phase 2: GTA-Gefühl | Phase 2 |
| Phase 3: Das eigentliche Spiel | Phase 3 |
| Phase 4: Lebendige Stadt | Phase 4 |
| Phase 5: Spieltiefe | Phase 5 |
| Schadenssystem (Abschnitt B) | Phase 2 (Anzeige), Phase 3 (Auswirkung) |
| Geschäfte als Einnahme (Abschnitt D) | Phase 4 (passiv), Phase 5 (Besitz) |
| Helikopter (5 Sterne) | Optional nach Phase 4 |
