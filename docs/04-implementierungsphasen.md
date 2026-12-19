# Implementierungsphasen: Small City

Stand: 2026-12-18 · Revision 2 · Basis: `03-plan.md`

Jede Phase hat ein Ziel, Arbeitspakete und ein **Exit-Kriterium**. Eine Phase ist erst abgeschlossen, wenn das Exit-Kriterium erfüllt ist. Das Spiel ist nach jeder Phase spielbar und über GitHub Pages erreichbar. Jede Phase ist damit auch ein möglicher Endpunkt.

Grundregel: **Erst die Kernschleife einmal komplett, dann in die Breite.** Deshalb kommt der Auftrag mit Fahndung und Belohnung (Phase 2) vor Verkehr, Passanten und Missionsvielfalt.

Die Änderungen gegenüber Revision 1 stehen in `05-plan-review.md`.

---

## Übersicht

| Phase | Name | Ergebnis |
|---|---|---|
| 0 | Fundament | Fahrzeugmodell entschieden, Werkzeuge, CI und Deployment laufen |
| 1 | Spielbare Grundlage | Zu Fuß und mit drei Autos durch die Stadt |
| 2 | Kernschleife (Vertical Slice) | Ein Auftrag mit Fahndung, Flucht oder Festnahme und Geld |
| 3 | Lebende Straßen | Verkehr, Passanten, Schaden, Audio |
| 4 | MVP | Fünf Missionstypen, Wirtschaft, Garage, Werkstatt, Speichern |
| 5 | Lebendige Stadt | Vier Viertel, Tag und Nacht, Zufallsereignisse, Fahndung bis 5 Sterne |
| 6 | Spieltiefe und Release | Story, Besitz, Balancing, Politur |

---

## Phase 0: Fundament

**Ziel:** Die riskanteste Technik-Entscheidung (Fahrzeugmodell) wird getroffen, und alle Werkzeuge stehen, bevor Inhalte entstehen.

**Stand:** Umgesetzt bis auf die unten markierten Punkte. Details zum Ergebnis in `03-plan.md`, Abschnitt 7.2.

### Arbeitspakete

- [x] Projekt anlegen: Vite, TypeScript, Vitest, Playwright.
- [x] `CLAUDE.md` mit Architekturregeln (`03-plan.md`, Abschnitt 4.2), Befehlen und Definition of Done.
- [x] GitHub Actions: Workflow `.github/workflows/ci.yml` (Tests, Browser-Test, Deployment). *Offen: GitHub-Pages-Quelle in den Repository-Einstellungen auf „GitHub Actions“ setzen, und der Workflow ist noch nicht auf GitHub gelaufen.*
- [x] Three.js-Szene mit Licht, Schatten und Kamera.
- [x] Game-Loop mit festem Physik-Takt (60 Hz), begrenztem Zeitschritt und Pause bei Tab-Wechsel.
- [x] Startbildschirm „Klicken zum Starten“ (Audio-Freigabe). *Pointer Lock folgt mit der Kamera in Phase 1.*
- [x] Eingabe über physische Tasten (`KeyboardEvent.code`). *Belegungsdatei folgt in Phase 1.*
- [x] Rapier einbinden, Testfläche mit Boden und Mauer. *Rampe fehlt noch, sie kommt mit dem Verkehr in Phase 3.*
- [x] **Fahrzeug-Spike:** Varianten A (Raycast) und B (Arcade) verglichen. Entscheidung: A (Raycast), nach Browser-Test. Haftung und Lenkung sind in Phase 1 abzustimmen.
- [x] Physik-Tests in Node: Beschleunigung 0–100 km/h, Geradeausfahrt, Lenkung, Kurvenstabilität, Aufprall bei 200 km/h.
- [x] Debug-Overlay (F3), Tuning-Panel (nur Dev), Rücksetzen mit R. *Teleport und „Fahrzeug erzeugen“ fehlen noch, sie kommen in Phase 1.*
- [ ] Asset-Pipeline-Probe: ein Modell durch `gltf-transform` (Meshopt, KTX2), Größe messen. *Offen: Es gibt noch kein Modell. Kommt mit dem ersten Asset in Phase 1.*
- [x] `LICENSES.md` angelegt, Abhängigkeiten mit Lizenz erfasst. Keine externen Assets in Phase 0.
- [x] Lizenzfeld in `package.json` gesetzt (`"license": "GPL-3.0-only"`).
- [x] Stil-Probe: Straßenabschnitt mit Platzhaltern, Beleuchtung und Schatten geprüft (Screenshot im Browser).

### Exit-Kriterium

- [x] Das Fahrzeugmodell ist entschieden und mit Begründung in `03-plan.md`, Abschnitt 7.2, festgehalten.
- [ ] Das Testauto hält 60 FPS auf dem Referenzgerät. *Offen: Gemessen wurde nur headless mit Software-Rendering (ca. 40 FPS). Das sagt nichts über das Referenzgerät.*
- [x] Physik-Tests bestehen (17 Tests grün).
- [ ] Die Version auf GitHub Pages startet in Chrome und Firefox. *Offen: Pages ist noch nicht eingerichtet, Firefox nicht getestet. Der Smoke-Test läuft lokal in Chromium.*
- [x] `LICENSES.md` existiert und listet jede verwendete Quelle.
- [ ] Die gebuchten Stunden von Phase 0 sind mit der Schätzung (40–60 h) verglichen. *Offen: Stunden wurden nicht erfasst. Ohne diese Angabe ist keine Kalibrierung möglich.*

---

## Phase 1: Spielbare Grundlage

**Ziel:** Man kann zu Fuß durch die Stadt gehen, in eins von drei Autos steigen und fahren.

### Arbeitspakete

- [x] Stadt-Raster `data/city.txt` mit 4 × 4 Blöcken, vier Vierteln und Verstecken. Zeichenliste festgelegt (`03-plan.md`, Abschnitt 5.2). Parser mit Prüfung in `src/world/city-grid.ts`, Tests in `tests/world/`.
- [x] Builder: Straßen, Gehwege, Gebäude-Platzhalter und Orte aus dem Raster erzeugen, mit Instancing. *Logik in `src/world/city-layout.ts`, Darstellung in `src/render/city-view.ts`.*
- [x] Kollisionsgeometrie für Gebäude und Bordsteine. *`src/physics/city-colliders.ts`, Maße in `src/world/city-dimensions.ts`, getestet in `tests/physics/city-physics.test.ts`.*
- [ ] Spielfigur mit einem fertigen Animationsset (Idle, Gehen, Rennen, Springen). *Offen: Es gibt nur eine Platzhalterfigur aus Quadern mit Gehen, Rennen, Springen und Stehen per Code (`src/render/player-model.ts`). Das fertige Set braucht eine Asset-Quelle mit freier Lizenz und eine Freigabe zum Herunterladen.*
- [x] Kamera zu Fuß und im Auto, jeweils mit Kollisionsprüfung (`src/game/camera.ts`, Strahl von der Kamera zum Blickpunkt). *Ungetestet im Spiel, nur per Code geprüft.*
- [x] Ein- und Aussteigen ohne Animation (E, Hinweis neben dem Auto, Ausstieg nur unter 5 km/h). *`src/game/game.ts`, getestet in `tests/game/game.test.ts`.*
- [x] Drei Fahrzeuge: Kleinwagen, Limousine, Sportwagen, Parameter aus `data/vehicles.json` mit Prüfung in `src/vehicles/catalog.ts`.
- [x] Geparkte Autos in der Stadt verteilen (fester Seed, Plätze am Straßenrand in `src/world/city-spawns.ts`).
- [x] Handbremse (Leertaste) und Aufrichten per R. R richtet das Auto an seiner Stelle wieder gerade auf.
- [x] HUD-Grundgerüst: Tacho, Fahrzeugname, Interaktionshinweis.
- [x] Texte aus `data/texts.json` für Startbildschirm, HUD und Hinweise. Der Spike behält seine Phase-0-Texte.
- [x] Debug-Befehle: Teleport zu jedem Ort im Raster, im Dev-Menü „Entwicklung“ (nur Dev).

*Stand: Alle Arbeitspakete außer dem Animationsset sind umgesetzt. Die Exit-Kriterien prüfen Menschen am Spiel (Testrunde, zwei Fahrer, Download) und sind deshalb offen.*

### Exit-Kriterium

- Man kommt von der Spielfigur zum Auto, steigt ein und fährt durch alle vier Viertel.
- Auf einer 15-Minuten-Testrunde gibt es keine Blocker-Bugs (Hängenbleiben, Durchfallen, Kamera in Wänden).
- Zwei Fahrer bestätigen, dass sich die drei Autos klar unterschiedlich anfühlen.
- Download und Zeit bis spielbar liegen im Budget (`03-plan.md`, Abschnitt 10.1).

---

## Phase 2: Kernschleife (Vertical Slice)

**Ziel:** Die Kernschleife ist einmal komplett spielbar: Auftrag annehmen, Auto stehlen, Fahndung, Flucht oder Festnahme, Geld. Danach ist klar, ob das Spiel Spaß macht.

Bewusst **nicht** in dieser Phase: Verkehr, Passanten, Missions-Framework, Shop, Speichern.

### Arbeitspakete

- [x] Fahndungszustand mit 0–3 Sternen und Ereignisbus (`crime:committed`, `police:lost-sight`, `player:arrested`). *Logik in `src/wanted/`, Bus in `src/engine/events.ts`, im Spiel angeschlossen (`src/game/game.ts`).*
- [~] Auslöser: Diebstahl (bemerkt durch Streife oder Alarmanlage), Kollision mit Polizei, Raserei (`03-plan.md`, Abschnitt 6.2). *Diebstahl, Raserei und Nähe zur Polizei sind angeschlossen. Echte Kollisionsereignisse fehlen: „Kollision“ ist bisher ein Abstand unter 3,5 m.*
- [x] Streifen patrouillieren auf festen Routen. Spawn-Regeln nach Abschnitt 6.5 (`src/police/police-system.ts`). *Streifen setzen sich bei Stillstand zurück und auf die Route, wenn sie festhängen.*
- [x] Polizei-Zustandsautomat: Patrouille, Verfolgung, Suche, Rückkehr (Abschnitt 6.4, `src/police/officer.ts`).
- [x] Sichtprüfung mit Abstand, Sichtlinie und Sichtkegel, höchstens 10-mal pro Sekunde (Abschnitt 6.3). *Sichtlinie per Strahl über die Gebäude, im Spiel angeschlossen.*
- [~] Abklingen, Wiedersehen, Versteck (Abschnitt 6.4). *Logik fertig und getestet, Versteck-Erkennung im Spiel fehlt.*
- [ ] Straßensperre bei 3 Sternen.
- [x] Festnahme mit Fortschrittsbalken und Folgen (Abschnitt 6.6). *Fortschritt, Balken im HUD, Rücksetzung zum Start, 10 % Bargeldabzug (mind. 100 $) und Auftrag fehlgeschlagen.*
- [x] **Ein Auftrag, fest verdrahtet:** Auftraggeber-Punkt, bestimmtes Auto stehlen, zum Ziel bringen, Belohnung. *`data/missions.json`, Zustandsautomat in `src/missions/theft-mission.ts`. Der Auftraggeber ist eine Garage, das Ziel eine Werkstatt.*
- [~] Geldkonto (ohne Shop). *Startguthaben, Belohnung, Festnahme-Abzug und Anzeige sind da (`src/economy/wallet.ts`). Speichern und Ausgaben fehlen.*
- [x] HUD: Sterne, Sichtkontakt-Symbol, Festnahme-Balken, Geld, Auftragsanzeige, Zielmarker. *Der Zielmarker ist eine Säule mit Ring am Ort oder am Zielauto.*
- [ ] Audio-Grundlage: Sirene, Warnton bei Sichtkontakt, einfaches Motorgeräusch.
- [~] `data/balance.json` mit allen Fahndungswerten, im Tuning-Panel änderbar. *Datei und Prüfung sind da (`src/wanted/balance.ts`). Tuning-Panel fehlt.*
- [~] Debug: Sichtkegel und Sichtlinien einblenden, Sterne setzen. *Sterne setzen und +1.000 $ sind im Entwicklungspanel (nur Dev). Sichtkegel fehlen.*
- [~] Tests: Fahndungslogik (Vitest), Polizei erreicht ein Ziel in Node. *Fahndungslogik, Streifen und Lenkrichtung getestet. Eine Streife, die im Spiel ein Ziel erreicht, ist nur im Browser geprüft.*

### Exit-Kriterium (Vertical Slice)

- Ein Tester ohne Erklärung schafft die Kernschleife in höchstens 10 Minuten.
- In mindestens 10 Fluchtläufen gelingt die Flucht bei 1–2 Sternen in etwa 80 % der Fälle, bei 3 Sternen in etwa 50 %.
- Mindestens zwei externe Tester haben über den GitHub-Pages-Link gespielt. Ihre Antworten sind notiert (Was war unklar? Was war unfair? Wann hast du aufgehört?).
- **Entscheidungspunkt:** Weitermachen, die Fahndung überarbeiten oder das Konzept ändern. Die Entscheidung wird im Repository festgehalten.

---

## Phase 3: Lebende Straßen

**Ziel:** Die Stadt fühlt sich bewohnt an. Autos können kaputtgehen.

### Arbeitspakete

- [ ] Verkehr auf festen Routen, höchstens 15 aktiv, Anhalten bei Hindernissen (`03-plan.md`, Abschnitt 5.4).
- [ ] 4–5 Ampelkreuzungen mit einfachem Zyklus.
- [ ] Fahrzeuge an roter Ampel übernehmen (Fahrer läuft davon).
- [ ] Streifen fahren im Verkehr mit.
- [ ] Passanten auf Gehwegen, höchstens 20 aktiv, Ausweichen und Wegspringen, Umfallen und Aufstehen.
- [ ] Neuer Auslöser: Passant angefahren (Abschnitt 6.2).
- [ ] Schadenssystem mit Auswirkung, Rauch, Liegenbleiben und Abschleppen (Abschnitt 7.3).
- [ ] Spieler zu Fuß angefahren: Umfallen, 2 s ohne Steuerung.
- [ ] SUV und Transporter.
- [ ] Audio: Motor nach Drehzahl, Reifen, Umgebung je Viertel.
- [ ] Performance-Messung mit vollem Verkehr und allen Passanten.

### Exit-Kriterium

- Eine 10-minütige Fahrt durch alle Viertel mit vollem Verkehr hat keine Blocker-Bugs und hält das Performance-Budget.
- Die Fluchtquote aus Phase 2 ist um höchstens 10 Prozentpunkte schlechter geworden. Verkehr darf die Flucht erschweren, aber nicht unmöglich machen.
- Ein beschädigtes Auto zeigt die Auswirkung beim Fahren, ein Auto mit 0 % bleibt liegen.

---

## Phase 4: MVP

**Ziel:** Ein vollständiger Spielzyklus mit Fortschritt: verschiedene Aufträge, Geld ausgeben, Autos besitzen, Spielstand behalten.

### Arbeitspakete

- [ ] Missions-Framework, abgeleitet aus dem Auftrag aus Phase 2 (`03-plan.md`, Abschnitt 9.1).
- [ ] Fünf Missionstypen (Abschnitt 9.2), Definitionen in `data/missions.json`.
- [ ] Auftraggeber mit Missionsbrett.
- [ ] Autos kaufen (Händler oder Garage).
- [ ] Garage: mehrere Fahrzeuge besitzen und wechseln.
- [ ] Werkstatt: Reparatur gegen Geld.
- [ ] Minimap mit Zielmarker.
- [ ] Speicherpunkte im Apartment und in der Garage (Abschnitt 10.5).
- [ ] Hauptmenü, Pause, Reset, Grundeinstellungen (Lautstärke, Kamerawackeln).
- [ ] Tests: Missionszustände, Wirtschaft, Speichern und Migration.
- [ ] Wirtschaftswerte nach dem Playtest anpassen (Abschnitt 8).

### Exit-Kriterium (MVP)

- Ein Tester ohne Entwicklerhilfe nimmt Aufträge an, verdient Geld, kauft ein Auto, erlebt Fahndung und entkommt.
- Ein Spielstand überlebt Neuladen und Schließen des Browsers.
- Alle fünf Missionstypen sind in Playtests gespielt.
- Die Limousine ist im Playtest nach 20–40 Minuten erreichbar.

---

## Phase 5: Lebendige Stadt

**Ziel:** Die Stadt wirkt abwechslungsreicher, Fahndung wird heftiger.

### Arbeitspakete

- [ ] Vier Viertel mit eigenen Gebäudesets und Farbwelt.
- [ ] Tag- und Nachtwechsel: Beleuchtung, Polizeipräsenz und Aufträge abhängig von der Tageszeit.
- [ ] Zufallsereignisse (3–5 Typen) mit Cooldown: Auto-Diebstahl vor dem Spieler, Unfall an einer Kreuzung, Geldtransporter, Rennherausforderung.
- [ ] Zwei bis drei Innenräume (Apartment, Werkstatt, ein Missionsgebäude), Übergang über Überblendung.
- [ ] Geschäfte mit passivem Einkommen (einfache Version).
- [ ] Fahndung bis 5 Sterne: mehr Sperren, Verstärkung. Helikopter optional.
- [ ] Gamepad-Unterstützung (optional).
- [ ] Performance-Pass: LOD, Culling für Verkehr und Passanten.
- [ ] Chunk-Prüfung nur, wenn die Messungen es verlangen (`01-spezifikation-review.md`, Punkt K6).

### Exit-Kriterium

- Eine Fünf-Minuten-Runde bietet mindestens drei verschiedene Situationen, die nicht nur aus Fahren bestehen.
- Das Performance-Budget wird in allen vier Vierteln eingehalten, auf dem schwächeren Gerät mit mindestens 45 FPS.
- Der Tag- und Nachtwechsel verändert Polizeipräsenz und Aufträge, nachweisbar im Test.

---

## Phase 6: Spieltiefe und Release

**Ziel:** Ein vollständiges kleines Spiel, das man durchspielen kann.

### Arbeitspakete

- [ ] Story: 10–15 Missionen in einer Kette, mit Auftraggeber und 2–3 Figuren (falls Entscheidung 8 dafür ausfällt).
- [ ] Besitz: Wohnungen und Geschäfte kaufen.
- [ ] Progression: Viertel, Garagen und Aufträge freischalten.
- [ ] Fahrzeugliste auf 10–15 Fahrzeuge ausbauen.
- [ ] Balancing: Preise, Fahndung, Verkehrsdichte aus den Playtests.
- [ ] Audio-Pass: Musik (eigene oder lizenzierte Stücke), Umgebung.
- [ ] Einstellungen: Tastenbelegung, Grafikstufe, getrennte Lautstärken.
- [ ] Spielstand exportieren und importieren.
- [ ] Vor einer breiten Veröffentlichung: Lizenzen, Impressum und Datenschutz prüfen.
- [ ] Mindestens drei externe Tester spielen das ganze Spiel.

### Exit-Kriterium

- Das Spiel ist vom Anfang bis zum Ende spielbar.
- Keine offenen Blocker-Bugs in der Abnahme-Checkliste.
- Die Version auf GitHub Pages läuft in Chrome, Edge und Firefox.
- Alle Lizenzen sind in `LICENSES.md` erfasst.

---

## Dauerthemen (jede Phase)

- **Tests:** Alle Tests laufen im CI. Neue Systeme bekommen Logik-Tests.
- **Deployment:** `main` ist immer spielbar und auf GitHub Pages erreichbar.
- **Playtest-Notizen:** Einmal pro Woche 15 Minuten spielen, Notizen mit Datum.
- **Lizenz-Log:** Jede neue Asset-Quelle sofort in `LICENSES.md`.
- **Messung:** Ist-Werte für Budgets am Ende jeder Phase in `03-plan.md`, Abschnitt 10.1.
- **Stunden buchen:** Gearbeitete Stunden je Phase notieren und am Monatsende mit der Schätzung vergleichen (`03-plan.md`, Abschnitt 12.2).
- **Architektur-Check:** Vor jedem Phasenabschluss prüfen, ob die Regeln aus `CLAUDE.md` eingehalten sind.
- **Dokumente:** Plan und Phasen aktualisieren, wenn sich Entscheidungen ändern.

---

## Zuordnung zur Spezifikation

| Spezifikation | Hier |
|---|---|
| Phase 1: Spielbare Grundlage | Phase 0 und 1 |
| Phase 2: GTA-Gefühl (Polizei, Passanten, Verkehr) | Phase 2 (Polizei) und Phase 3 (Verkehr, Passanten) |
| Phase 3: Das eigentliche Spiel | Phase 2 (ein Auftrag) und Phase 4 |
| Phase 4: Lebendige Stadt | Phase 5 |
| Phase 5: Spieltiefe | Phase 6 |
| Schadenssystem (Abschnitt B) | Phase 3 |
| Geschäfte als Einnahme (Abschnitt D) | Phase 5 (passiv), Phase 6 (Besitz) |
| Helikopter (5 Sterne) | Optional in Phase 5 |
