# Projektplan: Small City

Stand: 2026-12-18 · Basis: `01-spezifikation-review.md`, `02-vision.md`

Alle Zahlen in diesem Dokument sind **Startwerte**. Sie werden in Phase 0 und in den Playtests geprüft und angepasst.

---

## 1. Ziele und Umfang

### Im Umfang (Erstumfang bis Phase 3)

- Kompakte Stadt: 4 × 4 Blöcke, vier Viertel.
- Zu Fuß und im Auto spielbar, Ein- und Aussteigen.
- 6 Fahrzeugtypen mit unterschiedlichen Eigenschaften, 10–15 Fahrzeuge in Phase 5.
- Fahndungssystem mit 0–5 Sternen, Polizei mit Zustandsautomat, Sichtverlust.
- Einfacher Verkehr auf festen Routen, bis 20 Fußgänger.
- 5 Missionstypen, Geld, Garage, Werkstatt, Schadenssystem.
- Speichern im Browser, Hauptmenü, Pause.

### Später (Phase 4 und 5)

- Tag- und Nachtwechsel, Zufallsereignisse, 2–3 Innenräume.
- Geschäfte als Einkommen, Wohnungs- und Geschäftsbesitz.
- Story mit 10–15 Missionen, 2–3 Figuren.
- Gamepad-Unterstützung (optional).

### Nicht im Umfang

Siehe `02-vision.md`, Abschnitt 7.

---

## 2. Zielplattform

| Punkt | Festlegung |
|---|---|
| Browser | Aktuelles Chrome und Edge (Pflicht), aktuelles Firefox (Pflicht), Safari (nach Möglichkeit). |
| Grafik-API | WebGL 2. |
| Eingabe | Tastatur und Maus. Gamepad optional in Phase 4. |
| Gerät | Desktop. Kein Mobile-Support. |
| Referenzgerät | Der eigene Laptop, plus ein schwächeres Gerät zum Gegenprüfen. |
| Auflösung | Referenz 1920 × 1080, Fenster skaliert. |
| Sprache | Offen, siehe Abschnitt 11. |

---

## 3. Technik-Stack

| Bereich | Entscheidung | Begründung |
|---|---|---|
| Sprache | **TypeScript** | Die Spezifikation nennt Vanilla JS. TypeScript fängt Fehler bei Datenformaten und Zustandsautomaten früh ab. Mehraufwand gering. |
| Build | **Vite** | Schneller Dev-Server, einfache Ausgabe als statische Dateien. |
| 3D | **Three.js** (aktuelle stabile Version) | Wie in der Spezifikation vorgesehen. Große Community, gute Dokumentation. |
| Physik | **Rapier** (JS-Paket `@dimforge/rapier3d-compat`) | WebAssembly, läuft im Browser ohne Sonderbehandlung. Raycast-Fahrzeug. |
| Modelle | GLB, bearbeitet in Blender | Standardformat für Three.js. |
| Animation | Three.js `AnimationMixer` | Vorhanden, keine eigene Engine nötig. |
| Audio | Web Audio API (dünne eigene Schicht) | Keine zusätzliche Bibliothek nötig. |
| UI | HTML und CSS, kleine TypeScript-Komponenten | Kein Framework. HUD ist überschaubar. |
| Tests | **Vitest** | Schnell, gut mit Vite. Für Logik, nicht für Rendering. |
| Speichern | `localStorage` mit JSON und Versionsfeld | Ausreichend für die Datenmenge. IndexedDB nur, falls nötig. |
| Hosting | Statisch, Entscheidung in Phase 5 | Offen, siehe Abschnitt 11. |
| Versionsverwaltung | Git (empfohlen) | Das Verzeichnis ist aktuell kein Repository. |

---

## 4. Architektur

### 4.1 Module

```
src/
  engine/       Game-Loop (fester Physik-Takt), Renderer, Input, Ereignisbus
  world/        Stadt-Daten laden, Stadt bauen, Kollisionsgeometrie, Viertel
  player/       Spielfigur, Third-Person-Kamera, Laufen, Ein- und Aussteigen
  vehicles/     Fahrzeugmodelle, Fahrparameter, Schaden, Garage
  traffic/      Verkehr auf festen Routen, Ampeln (vereinfacht)
  pedestrians/  Passanten, einfache Pfade, Fluchtverhalten
  police/       Fahndungszustand (Sterne), Polizei-Zustandsautomat, Sichtprüfung
  missions/     Missionsdefinitionen, Zustandsautomaten, Belohnungen
  economy/      Geld, Preise, Reparaturen, Einnahmen
  hud/          Minimap, Sterne, Geld, Missionsanzeige, Menüs
  audio/        Motor, Sirenen, Umgebung, Musik
  save/         Speichern, Laden, Versionsprüfung, Reset
  debug/        Overlay mit FPS, Draw Calls, aktive NPCs
data/
  city.json     Stadt-Raster: Blöcke, Straßen, Gebäude, Orte
  vehicles.json Fahrzeugparameter
  missions.json Missionsdefinitionen
  balance.json  Startwerte für Geld, Fahndung, Preise
```

### 4.2 Regeln

- **Daten statt Code:** Stadt, Fahrzeuge, Missionen und Balancing kommen aus `data/`. Änderungen erfordern keine Code-Änderung.
- **Kommunikation über Ereignisse:** Systeme senden Ereignisse (z. B. `crime:committed`, `police:lost-sight`, `mission:completed`). Sie rufen sich nicht direkt auf.
- **Logik unabhängig vom Rendering:** Fahndung, Wirtschaft, Schaden und Missionszustände sind reine Funktionen oder Klassen ohne Three.js-Abhängigkeit. So sind sie testbar.
- **Fester Physik-Takt:** Rapier läuft mit 60 Hz. Rendering ist entkoppelt.
- **Aktive Simulation begrenzen:** Nur Objekte in der Nähe des Spielers werden voll simuliert. Entfernte Fahrzeuge und Passanten werden vereinfacht oder entfernt.

---

## 5. Stadt und Daten

### 5.1 Stadt

- 4 × 4 Straßenblöcke. Daraus ergeben sich 5 × 5 = 25 Kreuzungspunkte. Davon sind 4–5 Ampelkreuzungen (festgelegt in Phase 1).
- Vier Viertel als Zonen im Raster, jeweils mit Gebäudeset und Farbwelt.
- 20–30 Gebäude, davon 2 Tankstellen, 1 Werkstatt, 1 Garage, 1 Apartment, 1 Polizeistation.
- Die Stadt ist eine Raster-Datei (`city.json`). Ein Builder erzeugt daraus Straßen, Gebäude und Kollisionsgeometrie.

### 5.2 Kollisionen

- Gebäude und Umgebung: vereinfachte Kollisionsformen (Boxen), nicht die sichtbare Geometrie.
- Fahrzeuge: vereinfachte Karosserie (Quader oder Konvexhülle).
- Kontinuierliche Kollisionserkennung (CCD) für schnelle Fahrzeuge aktivieren, damit sie nicht durch Wände fallen.

### 5.3 Verkehr (MVP)

- Feste Routen (Splines) auf den Fahrspuren, Richtung pro Spur festgelegt.
- Ampeln als einfacher Zyklus, kein Verkehrsfluss-Modell.
- Maximal 15 aktive Verkehrsfahrzeuge im Umkreis des Spielers.
- Verkehrsfahrzeuge weichen Hindernissen aus, indem sie anhalten oder abbiegen. Kein Ausweichen auf der Gegenspur.

---

## 6. Fahndungssystem

Das Fahndungssystem ist die Kernmechanik. Die Startwerte unten sind Vorschläge.

### 6.1 Sterne

| Stern-Stufe | Reaktion |
|---|---|
| 0 | Keine Polizei. |
| 1 | Eine Streife fährt aus der Station los. |
| 2 | Zwei Streifen. |
| 3 | Zusätzlich eine Straßensperre an der nächsten Kreuzung. |
| 4 | Verstärkung: stärkere Streifen, schnellere Reaktion. |
| 5 | Großfahndung: mehrere Sperren, Verstärkung. Helikopter optional nach Phase 4. |

Sterne 4 und 5 gehören nach Phase 4 (siehe Phasenplan). In Phase 2 sind nur 0–3 Sterne vorgesehen.

### 6.2 Auslöser

| Ereignis | Stern-Zuwachs |
|---|---|
| Fahrzeugdiebstahl | +1 |
| Crash mit einem Polizeifahrzeug | +1 |
| Gezielt gerammt | +1 |
| Zu schnell in Sichtweite einer Streife (mindestens 2 s) | +1 |

Ein Auslöser erhöht den Stern-Level höchstens einmal pro Ereignis. Mehrfach hintereinander derselbe Auslöser wird nach einem Cooldown von 10 s erneut gezählt.

### 6.3 Sichtprüfung

- Ein Polizist sieht den Spieler, wenn: Abstand ≤ 80 m (Streife) bzw. ≤ 120 m (Verstärkung), **und** eine Sichtlinie besteht (Raycast ohne Hindernis), **und** der Spieler im Sichtkegel von 120° vor dem Polizisten ist.
- Die Polizei fährt zur letzten bekannten Position und schätzt die Bewegung des Spielers für 0,5 s voraus.

### 6.4 Sichtverlust und Abklingen

- Verliert die Polizei den Spieler, geht sie in den **Suchmodus**: 20 s an der letzten bekannten Position suchen.
- Während der Spieler nicht gesehen wird, sinkt der Stern-Level um 1 alle 15 s.
- Bei 0 Sternen endet die Fahndung. Polizeifahrzeuge kehren zur Station zurück.
- **Versteck:** Fährt der Spieler mit ausgeschaltetem Motor für 10 s in die Garage oder in eine Gasse außerhalb jeder Sichtlinie, sinkt der Stern-Level schneller (1 Stern alle 5 s).

### 6.5 Fairness

- Streifen spawnen mindestens 150 m entfernt und außerhalb des Sichtkegels.
- Höchstgeschwindigkeit der Polizei: 105 % der Spieler-Höchstgeschwindigkeit in Stufe 1–2, bis 110 % in Stufe 4–5. Das Spiel soll faire Fluchten erlauben.
- Keine Polizei spawnt direkt vor dem Spieler.

---

## 7. Fahrzeuge und Schaden

### 7.1 Fahrzeugtypen (Startwerte)

| Typ | Höchstgeschw. (km/h) | Griff (1–5) | Eigenschaft | Verwendung |
|---|---|---|---|---|
| Kleinwagen | 140 | 4 | Wendig, langsam | Startauto |
| Limousine | 170 | 3 | Durchschnitt | Allrounder |
| Sportwagen | 220 | 2 | Schnell, schwer zu kontrollieren | Rennen, Flucht |
| SUV | 165 | 3 | Robust, etwas träge | Verstärkte Fahrzeugkollisionen |
| Transporter | 130 | 3 | Groß, langsam | Lieferungen, Geldtransport |
| Polizeiauto | 200 | 3 | Schnell, stabil | Nur NPC |

Die Werte sind Startpunkte für Phase 0. Die Unterschiede müssen beim Fahren spürbar sein. Zusätzlich: Masse, Beschleunigung, Federung und Bremsen als Parameter in `vehicles.json`.

### 7.2 Schaden

- Jedes Fahrzeug hat einen Zustand von 0–100 %.
- Crashes verringern den Zustand abhängig von der Aufprallgeschwindigkeit.
- Bei 70–100 %: normal. Bei 40–70 %: Lenkung und Griff nehmen um bis zu 15 % ab. Bei 0–40 %: zusätzlich Höchstgeschwindigkeit um bis zu 25 % reduziert, Rauch-Effekt.
- Reparatur in der Werkstatt gegen Geld (Richtwert: 10–50 % des Kaufpreises, je nach Schaden).

### 7.3 Garage

- Der Spieler besitzt mehrere Fahrzeuge, die in der Garage stehen.
- Fahrzeugwechsel an der Garage, das Fahrzeug erscheint dort.
- Fahrzeuge bleiben nach Schaden in ihrem Zustand. Ein beschädigtes Auto kann nicht verschwinden.

---

## 8. Wirtschaft

Alle Beträge sind Richtwerte in einer fiktiven Währung (`$`). Sie werden in `balance.json` geführt.

| Punkt | Startwert |
|---|---|
| Startguthaben | 2.000 $ |
| Startfahrzeug | Kleinwagen (gebraucht, leicht beschädigt) |
| Missionseinnahmen | 300–2.000 $ je nach Auftrag |
| Autopreise | 3.000–25.000 $ |
| Reparaturkosten | 10–50 % des Kaufpreises |
| Geschäfte (Phase 4) | Passives Einkommen, alle 60 s ein kleiner Betrag |
| Wohnungen und Geschäfte kaufen (Phase 5) | Preise erst nach Phase 4 festlegen |

Ziel: Der Spieler sollte nach etwa 20–30 Minuten Spielzeit ein besseres Auto kaufen können.

---

## 9. Missionen

### 9.1 Framework

- Eine Mission ist ein Zustandsautomat mit Zuständen wie `bereit`, `aktiv`, `erfolgreich`, `fehlgeschlagen`.
- Trigger sind Zonen, Zeit, Ereignisse oder Fahrzeugstatus.
- Jede Mission hat Belohnung, Fehlschlag-Bedingungen und optional Zeitlimit.
- Missionen werden in `missions.json` beschrieben und vom Framework ausgeführt.

### 9.2 Missionstypen (MVP)

1. **Fahrzeugdiebstahl:** Ein bestimmtes Auto zu einem Ziel bringen. Die Polizei reagiert.
2. **Paketlieferung:** Lieferung innerhalb eines Zeitlimits, mit Checkpoints.
3. **Personentransport:** Fahrgast aufnehmen, zum Ziel bringen. Bonus für Tempo.
4. **Zeitrennen:** Checkpoints in festgelegter Reihenfolge, Bestzeit.
5. **Flucht:** Polizei abschütteln, Zeitlimit.

Alle Missionen werden in Phase 3 umgesetzt. Die Story in Phase 5 nutzt diese Typen.

---

## 10. Qualität: Performance, Tests, Playtests

### 10.1 Performance-Budget (Startwerte)

| Größe | Ziel |
|---|---|
| Bildrate | 60 FPS auf dem Referenzgerät, mindestens 45 FPS auf dem schwächeren Gerät. |
| Draw Calls | ≤ 300 im Blickfeld. Instancing und Zusammenfassen für Gebäude und Straßen. |
| Dreiecke im Blickfeld | ≤ 400.000. |
| Aktive Fußgänger | ≤ 20. |
| Aktiver Verkehr | ≤ 15. |
| Aktive Polizei | ≤ 6 (bei Sternen 4–5 bis 10). |
| Speicher | Keine dauerhafte Zunahme über 10 Minuten Spielzeit. |

Die Werte werden in Phase 0 gemessen und ggf. angepasst. Das Debug-Overlay zeigt Bildrate, Draw Calls, Dreiecke und aktive Objekte.

### 10.2 Automatisierte Tests

- Vitest für Fahndungslogik, Schaden, Wirtschaft und Missionszustände.
- Kein Test für Rendering. Stattdessen Sichtprüfung im Spiel.

### 10.3 Playtests

- Checkliste je Phase, abgearbeitet vor jedem Abschluss.
- Ab Phase 2: einmal pro Woche 15 Minuten selbst spielen und Notizen schreiben.
- Ab Phase 2: Fahndungsrunden mit Zählung, ob Entkommen gelingt. Ziel: 80 % für eine faire Flucht bei 1–2 Sternen.
- Phase 5: mindestens drei externe Tester.

### 10.4 Speichern

- `localStorage` mit einem JSON-Objekt und einem Versionsfeld.
- Beim Laden wird die Version geprüft. Ältere Versionen werden migriert, unbekannte abgelehnt.
- Ein Backup-Schlüssel hält den letzten gültigen Stand, falls der aktuelle beschädigt ist.
- Reset-Option im Menü.

---

## 11. Offene Entscheidungen

Diese Fragen müssen beantwortet werden, bevor die jeweilige Phase beginnt.

| # | Frage | Bis wann | Standard, falls keine Antwort |
|---|---|---|---|
| 1 | Wie viele Stunden pro Woche stehen zur Verfügung? | Vor Phase 0 | Keine Zeitangabe, nur Größenordnungen. |
| 2 | Story (Phase 5) ja oder nein? | Vor Phase 3 | Sandbox mit Missionen, Story nur als Option. |
| 3 | Schusswaffen ja oder nein? | Vor Phase 2 | Nein. Straftaten nur über Fahrzeuge. |
| 4 | Sprache der Oberfläche und Dialoge: Deutsch, Englisch oder beides? | Vor Phase 1 | Oberfläche Deutsch, Dialoge Deutsch. |
| 5 | Öffentliches Hosting oder nur lokal? | Vor Phase 5 | Lokal. Lizenz- und Datenschutzprüfung vor dem Hosting. |
| 6 | Asset-Budget: kostenpflichtige Packs erlaubt? | Vor Phase 0 | Nur kostenfrei nutzbare Assets, mit Lizenzprüfung. |

---

## 12. Risiken und Zeitplan

### 12.1 Risiken

| Risiko | Wahrscheinlichkeit | Auswirkung | Gegenmaßnahme |
|---|---|---|---|
| Scope-Ausweitung | Hoch | Hoch | Nicht-Ziele in `02-vision.md`. Neue Funktionen nur nach Phasenplan. |
| Asset-Lizenzen erlauben kein Web-Spiel | Mittel | Hoch | Lizenz-Audit in Phase 0, `LICENSES.md` führen, eigene Platzhalter. |
| Fahrzeugphysik instabil (Durchdringen, Überschlagen) | Hoch | Mittel | CCD, vereinfachte Kollisionsformen, Rücksetzen per Taste. |
| Polizei wirkt unfair oder nervig | Hoch | Hoch | Fairness-Regeln in Abschnitt 6.5, Playtests, Startwerte in `balance.json`. |
| Performance im Browser reicht nicht | Mittel | Mittel | Budget in Abschnitt 10.1, Instancing, Begrenzung aktiver NPCs. |
| Zu wenig Zeit | Hoch | Hoch | Kalibrierung nach Phase 0. Phasen sind Abbruchpunkte, jede ist spielbar. |
| Spiel fühlt sich leer an (nur Fahren) | Mittel | Hoch | Missionen und Fahndung früh (Phase 2–3). |

### 12.2 Zeitplan

Die Spezifikation nennt Richtwerte (Prototyp 1–3 Wochen, MVP 6–12 Wochen, GTA-Light 4–8 Monate). Diese Werte gelten für eine unbekannte Stundenzahl und sind nicht belegt.

Ich schlage vor:

- Richtwerte **nicht** als Zusage verwenden.
- Nach Phase 0 die tatsächliche Geschwindigkeit messen und den Plan neu kalibrieren.
- Puffer von 50 % einplanen.

Relative Größe der Phasen (ohne Zeitangabe):

| Phase | Relative Größe | Hauptrisiko |
|---|---|---|
| 0 Fundament | Klein | Technik-Entscheidungen falsch |
| 1 Grundlage | Mittel | Fahrzeug-Feel |
| 2 Fahndung (Vertical Slice) | Groß | KI-Balance |
| 3 MVP | Groß | Anzahl der Systeme |
| 4 Lebendige Stadt | Mittel bis groß | Performance |
| 5 Spieltiefe und Release | Groß | Inhalt und Politur |
