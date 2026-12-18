# Projektplan: Small City

Stand: 2026-12-18 · Revision 2 · Basis: `01-spezifikation-review.md`, `02-vision.md`, `05-plan-review.md`

Alle Zahlen in diesem Dokument sind **Startwerte**. Sie werden in Phase 0 und in den Playtests geprüft und angepasst. Spielwerte liegen später in `data/balance.json`, nicht im Code.

---

## 1. Ziele und Umfang

### Erstumfang (bis Phase 4, MVP)

- Kompakte Stadt: 4 × 4 Blöcke, vier Viertel, Verstecke in jedem Viertel.
- Zu Fuß und im Auto spielbar, Ein- und Aussteigen ohne Animation.
- 6 Fahrzeugtypen mit unterschiedlichen Eigenschaften.
- Fahndungssystem mit 0–3 Sternen, Polizei mit Zustandsautomat, Sichtverlust, Verstecken, Festnahme.
- Verkehr auf festen Routen, bis 20 Passanten.
- 5 Missionstypen, Geld, Garage, Werkstatt, Schadenssystem.
- Speichern an Speicherpunkten, Hauptmenü, Pause.

### Später (Phase 5 und 6)

- Fahndung bis 5 Sterne, Tag- und Nachtwechsel, Zufallsereignisse, 2–3 Innenräume.
- Geschäfte als Einkommen, Wohnungs- und Geschäftsbesitz.
- Story mit 10–15 Missionen, 2–3 Figuren, 10–15 Fahrzeuge.
- Gamepad-Unterstützung (optional).

### Nicht im Umfang

Siehe `02-vision.md`, Abschnitt 10.

---

## 2. Zielplattform

### 2.1 Festlegungen

| Punkt | Festlegung |
|---|---|
| Browser | Aktuelles Chrome, Edge und Firefox (Pflicht), Safari (nach Möglichkeit). |
| Grafik-API | WebGL 2. |
| Eingabe | Tastatur und Maus. Gamepad optional in Phase 5. |
| Gerät | Desktop. Kein Mobile-Support. |
| Referenzgerät | Der eigene Laptop, plus ein schwächeres Gerät zum Gegenprüfen. |
| Auflösung | Referenz 1920 × 1080, Fenster skaliert. |
| Hosting | GitHub Pages, automatisch aus `main` ab Phase 0. |
| Sprache | Offen, siehe Abschnitt 11. Texte liegen von Anfang an in einer Textdatei. |

### 2.2 Browser-Eigenheiten

| Thema | Problem | Lösung |
|---|---|---|
| Maus | Die Kamera braucht freie Mausbewegung. | Pointer Lock nach Klick ins Spiel. `Esc` gibt die Maus frei und pausiert. |
| Audio | Browser erlauben Ton erst nach einer Nutzeraktion. | Startbildschirm mit „Klicken zum Starten“. Audio wird erst dann gestartet. |
| Tab-Wechsel | Ein Hintergrund-Tab erzeugt beim Zurückkehren einen großen Zeitsprung. Die Physik würde springen. | Bei `visibilitychange` pausieren. Zeitschritt pro Bild auf höchstens 100 ms begrenzen. |
| Tastatur | Tastenbelegungen unterscheiden sich zwischen Layouts (QWERTZ, QWERTY). | Physische Tasten (`KeyboardEvent.code`) statt Zeichen verwenden. |
| Speicher | `localStorage` kann gelöscht werden oder voll sein. | Fehler abfangen, Hinweis anzeigen, Export als Datei in Phase 6. |

---

## 3. Technik-Stack

| Bereich | Entscheidung | Begründung |
|---|---|---|
| Sprache | **TypeScript** | Fängt Fehler bei Datenformaten und Zustandsautomaten früh ab. Mehraufwand gering. |
| Build | **Vite** | Schneller Dev-Server, Ausgabe als statische Dateien. |
| 3D | **Three.js** (aktuelle stabile Version) | Wie in der Spezifikation vorgesehen. Große Community, gute Dokumentation. |
| Physik | **Rapier** (JS-Paket `@dimforge/rapier3d-compat`) | WebAssembly, läuft im Browser und in Node. Das Fahrzeugmodell wird in Phase 0 geprüft (Abschnitt 7.2). |
| Modelle | GLB, bearbeitet in Blender | Standardformat für Three.js. |
| Asset-Pipeline | `gltf-transform` (Meshopt, KTX2) | Kleinere Downloads, schnellere Ladezeit. |
| Animation | Three.js `AnimationMixer` | Vorhanden, keine eigene Engine nötig. |
| Audio | Web Audio API (dünne eigene Schicht) | Keine zusätzliche Bibliothek nötig. |
| UI | HTML und CSS, kleine TypeScript-Komponenten | Kein Framework. Das HUD ist überschaubar. |
| Tuning | `lil-gui` (nur im Entwicklungsmodus) | Fahrzeug- und Fahndungswerte live ändern. |
| Tests | **Vitest** (Logik und Physik in Node), **Playwright** (Smoke-Test im Browser) | Logik und Fahrverhalten ohne Browser testbar, Start des Spiels im Browser geprüft. |
| CI und Deployment | GitHub Actions | Tests bei jedem Push, Deployment auf GitHub Pages. |
| Speichern | `localStorage` mit JSON und Versionsfeld | Ausreichend für die kleine Datenmenge an Speicherpunkten. |
| KI-Arbeitsregeln | `CLAUDE.md` im Repository | Architekturregeln, Befehle und Definition of Done für KI-gestützte Entwicklung. |

---

## 4. Architektur

### 4.1 Module

```
src/
  engine/       Game-Loop (fester Physik-Takt), Renderer, Input, Ereignisbus, Pause
  world/        Stadt-Raster lesen, Stadt bauen, Kollisionsgeometrie, Viertel, Verstecke
  player/       Spielfigur, Kamera (zu Fuß, im Auto), Laufen, Ein- und Aussteigen
  vehicles/     Fahrzeugmodell, Fahrparameter, Schaden, Garage
  traffic/      Verkehr auf festen Routen, Ampeln
  pedestrians/  Passanten, einfache Pfade, Ausweichen
  police/       Fahndungszustand (Sterne), Polizei-Zustandsautomat, Sichtprüfung, Festnahme
  missions/     Missionsdefinitionen, Zustandsautomaten, Belohnungen
  economy/      Geld, Preise, Reparaturen, Einnahmen
  hud/          Minimap, Sterne, Geld, Missionsanzeige, Menüs
  audio/        Motor, Sirenen, Umgebung, Musik
  save/         Speicherpunkte, Laden, Versionsprüfung, Reset
  debug/        Overlay, Debug-Befehle, Tuning-Panel (nur Entwicklungsmodus)
data/
  city.txt      Stadt-Raster (ein Zeichen pro Feld)
  vehicles.json Fahrzeugparameter und Preise
  missions.json Missionsdefinitionen
  balance.json  Fahndung, Wirtschaft, Schaden
  texts.json    Alle Texte der Oberfläche und Dialoge
```

### 4.2 Regeln

- **Daten statt Code:** Stadt, Fahrzeuge, Missionen, Texte und Balancing kommen aus `data/`.
- **Kommunikation über Ereignisse:** Systeme senden Ereignisse (z. B. `crime:committed`, `police:lost-sight`, `player:arrested`, `mission:completed`). Sie rufen sich nicht direkt auf.
- **Logik unabhängig vom Rendering:** Fahndung, Wirtschaft, Schaden und Missionszustände kennen Three.js nicht. Sie sind in Node testbar.
- **Fester Physik-Takt:** Rapier läuft mit 60 Hz. Rendering ist entkoppelt. Der Zeitschritt pro Bild ist begrenzt (Abschnitt 2.2).
- **Aktive Simulation begrenzen:** Nur Objekte in der Nähe des Spielers werden voll simuliert. Entfernte Fahrzeuge und Passanten werden entfernt und bei Bedarf neu erzeugt.
- **Diese Regeln stehen in `CLAUDE.md`,** damit sie bei KI-gestützter Entwicklung eingehalten werden.

### 4.3 Entwicklungswerkzeuge

Nur im Entwicklungsmodus, ab Phase 0:

| Werkzeug | Zweck |
|---|---|
| Debug-Overlay | Bildrate, Draw Calls, Dreiecke, aktive Objekte, aktueller Polizeizustand |
| Debug-Befehle | Teleport zu Orten, Sterne setzen, Geld setzen, Fahrzeug erzeugen, Tageszeit setzen (ab Phase 5) |
| Tuning-Panel | Fahrzeug- und Fahndungswerte live ändern und als JSON exportieren |
| Sichtlinien-Anzeige | Sichtkegel und Sichtlinien der Polizei einblenden |

---

## 5. Stadt und Daten

### 5.1 Stadt

- 4 × 4 Straßenblöcke. Daraus ergeben sich 5 × 5 = 25 Kreuzungspunkte. Davon sind 4–5 Ampelkreuzungen (ab Phase 3).
- Vier Viertel als Zonen im Raster, jeweils mit Gebäudeset und Farbwelt.
- 20–30 Gebäude, davon 2 Tankstellen, 1 Werkstatt, 1 Garage, 1 Apartment, 1 Polizeistation.
- Mindestens ein Versteck pro Viertel (Gasse, Tiefgarage, Unterführung).

### 5.2 Stadt als Text-Raster

Die Stadt liegt in `data/city.txt`. Jedes Zeichen ist ein Feld. Der Builder erzeugt daraus Straßen, Gebäude, Orte und Kollisionsgeometrie. So lässt sich die Stadt in jedem Texteditor ändern, und Änderungen sind im Git-Diff lesbar.

Zeichenliste (Stand Phase 1, im Code in `src/world/city-grid.ts` als `CELL_KINDS`):

| Zeichen | Bedeutung |
|---|---|
| `=` | Straße (ein Feld breit) |
| `.` | Gehweg |
| `#` | Gebäude |
| `~` | Gasse (Versteck) |
| `P` | Park |
| `G` | Garage (Speicherpunkt, Versteck) |
| `A` | Apartment (Speicherpunkt) |
| `W` | Werkstatt |
| `T` | Tankstelle |
| `S` | Polizeistation |

Maße: Block 5 × 5 Felder, Straßen 1 Feld breit, also 25 × 25 Felder für 4 × 4 Blöcke. Ein Ort (Tankstelle, Polizei, Apartment, Werkstatt, Garage) ist ein 3 × 3 Feld großer Bereich aus gleichen Zeichen. Viertel sind die Blockquadranten: Downtown (NW), Wohnviertel (NO), Industrie (SW), Vorstadt (SO). Jeder Block hat Gehweg am Rand und Gebäude im Inneren. Eine Gasse teilt den Block in der Mitte.

Ein Karteneditor wie Tiled ist später möglich, aber nicht nötig.

### 5.3 Kollisionen

- Gebäude und Umgebung: vereinfachte Kollisionsformen (Boxen), nicht die sichtbare Geometrie.
- Fahrzeuge: vereinfachte Karosserie (Quader oder Konvexhülle).
- Kontinuierliche Kollisionserkennung (CCD) für schnelle Fahrzeuge, damit sie nicht durch Wände fahren.

### 5.4 Verkehr (ab Phase 3)

- Feste Routen (Splines) auf den Fahrspuren, Richtung pro Spur festgelegt.
- Ampeln als einfacher Zyklus.
- Maximal 15 aktive Verkehrsfahrzeuge im Umkreis des Spielers.
- Verkehrsfahrzeuge halten an, wenn etwas im Weg ist. Kein Ausweichen auf die Gegenspur.

---

## 6. Fahndungssystem

Das Fahndungssystem ist die Kernmechanik. Die Werte sind Startwerte.

### 6.1 Sterne

| Stern-Stufe | Reaktion | Ab Phase |
|---|---|---|
| 0 | Keine Fahndung. Streifen patrouillieren. | 2 |
| 1 | Eine Streife verfolgt den Spieler. | 2 |
| 2 | Zwei Streifen. | 2 |
| 3 | Zusätzlich eine Straßensperre an der nächsten Kreuzung in Fahrtrichtung, mindestens 100 m voraus. | 2 |
| 4 | Verstärkung: mehr Streifen, schnellere Reaktion. | 5 |
| 5 | Großfahndung: mehrere Sperren, Verstärkung. Helikopter optional. | 5 |

### 6.2 Auslöser

Eine Straftat zählt nur, wenn sie **bemerkt** wird.

| Straftat | Bemerkt, wenn | Folge |
|---|---|---|
| Fahrzeugdiebstahl (geparktes Auto) | Eine Streife hat Sicht, oder die Alarmanlage geht los (30 % Chance) | +1 Stern |
| Kollision mit einem Polizeifahrzeug über 20 km/h | Immer | +1 Stern |
| Raserei über 90 km/h | Eine Streife hat mindestens 2 s Sicht | Auf 1 Stern, falls 0 |
| Passant angefahren | Eine Streife hat Sicht | +1 Stern |

Dieselbe Straftat zählt erst nach 10 s erneut. Der Stern-Level steigt nie über das Maximum der aktuellen Phase.

### 6.3 Sichtprüfung

Eine Streife sieht den Spieler, wenn alle drei Bedingungen erfüllt sind:

- Abstand ≤ 80 m (bei Verstärkung ≤ 120 m),
- Sichtlinie ohne Hindernis (Raycast),
- Spieler im Sichtkegel von 120° vor dem Fahrzeug.

Die Sichtprüfung läuft höchstens 10-mal pro Sekunde pro Streife, nicht in jedem Bild.

### 6.4 Verfolgung, Suche und Abklingen

| Zustand | Verhalten |
|---|---|
| **Patrouille** | Fahren auf festen Routen. Keine Fahndung. |
| **Verfolgung** | Sichtkontakt. Fahren auf die Position des Spielers, 0,5 s vorausberechnet. |
| **Suche** | Kein Sichtkontakt. Fahren zur letzten bekannten Position, dann in angrenzende Straßen. |
| **Rückkehr** | 0 Sterne. Zurück zur Patrouille. |

- Das Abklingen beginnt 5 s nach Sichtverlust: 1 Stern weniger alle 15 s.
- Sieht eine Streife den Spieler wieder, wird der Abklingtimer zurückgesetzt. Die Sterne steigen dadurch nicht.
- **Versteck:** Steht der Spieler in einem Versteck (Gasse, Garage, Tiefgarage) mit ausgeschaltetem Motor oder zu Fuß, und keine Streife hat Sicht, klingt die Fahndung schneller ab: 1 Stern alle 5 s.
- Bei 0 Sternen endet die Fahndung.

### 6.5 Fairness

- Streifen spawnen mindestens 150 m entfernt und außerhalb der Sicht des Spielers.
- Keine Streife spawnt in Fahrtrichtung direkt vor dem Spieler.
- Höchstgeschwindigkeit der Polizei: 105 % der Spieler-Höchstgeschwindigkeit bei 1–2 Sternen, bis 110 % bei 4–5 Sternen.
- Das HUD zeigt, ob gerade eine Streife Sicht hat (Symbol und Ton). Der Spieler soll verstehen, warum er gefunden wird.

### 6.6 Festnahme

| Situation | Festnahme, wenn |
|---|---|
| Im Fahrzeug | Fahrzeug langsamer als 5 km/h, und eine Streife ist höchstens 6 m entfernt, für 3 s. |
| Zu Fuß | Eine Streife mit Sicht ist höchstens 8 m entfernt, für 3 s. |

Der Fortschritt bis zur Festnahme ist im HUD als Balken sichtbar. Wer wieder losfährt oder wegläuft, setzt ihn zurück.

**Folgen einer Festnahme:**

- Kurze Einblendung „Festgenommen“, dann Neustart vor der Polizeistation.
- 10 % des Bargelds werden abgezogen, mindestens 100 $.
- Ein gestohlenes Fahrzeug ist weg. Ein eigenes Fahrzeug steht danach in der Garage.
- Ein laufender Auftrag ist fehlgeschlagen.
- Sterne werden auf 0 gesetzt.

---

## 7. Fahrzeuge

### 7.1 Fahrzeugtypen (Startwerte)

| Typ | Höchstgeschw. (km/h) | Griff (1–5) | Eigenschaft | Preis | Ab Phase |
|---|---|---|---|---|---|
| Kleinwagen | 140 | 4 | Wendig, langsam | Startauto | 1 |
| Limousine | 170 | 3 | Durchschnitt | 6.000 $ | 1 |
| Sportwagen | 220 | 2 | Schnell, schwer zu kontrollieren | 25.000 $ | 1 |
| SUV | 165 | 3 | Robust, etwas träge | 9.000 $ | 3 |
| Transporter | 130 | 3 | Groß, langsam | 5.000 $ | 3 |
| Polizeiauto | 200 | 3 | Schnell, stabil | nicht käuflich | 2 |

Weitere Parameter in `vehicles.json`: Masse, Beschleunigung, Bremse, Federung, Lenkwinkel, Haltbarkeit.

### 7.2 Fahrzeugmodell (Spike in Phase 0)

Das Fahrgefühl ist die wichtigste Säule. Deshalb werden in Phase 0 zwei Varianten verglichen:

- **A:** Rapier-Raycast-Fahrzeug (Räder als Strahlen, Federung durch die Physik).
- **B:** Eigenes Arcade-Modell. Rapier wird nur für Kollisionen genutzt, Fahrverhalten ist eigener Code.

**Timebox:** höchstens 12 Stunden pro Variante (etwa eine Woche bei 10 Stunden pro Woche).

**Kriterien:**

| Kriterium | Ziel |
|---|---|
| Kurvenfahrt bei 100 km/h | Kontrollierbar, ohne Überschlag |
| Handbremse | Kontrolliertes Rutschen möglich |
| Aufprall auf Wand bei 200 km/h | Kein Durchdringen, kein Wegschleudern in die Luft |
| Parameter | Die drei Fahrzeuge aus Phase 1 fühlen sich nur durch Parameter unterschiedlich an |
| Testbarkeit | Beschleunigung und Bremsweg in Node messbar |

**Messergebnisse (Stand Phase 0, Tests in Node, `tests/physics/vehicle-spike.test.ts`):**

| Messung | A: Raycast | B: Arcade |
|---|---|---|
| 0–100 km/h bei Vollgas (ohne Mauer) | 15,2 s | 16,2 s |
| Tempo nach 40 s Vollgas (Cap 140 km/h) | 113,8 km/h | 133,6 km/h |
| Lenkung 3 s bei Gas 0,6, seitlicher Versatz | 11,0 m | 16,7 m |
| Kurve bei ~100 km/h, Vollausschlag 4 s: maximale Neigung | 5,1° | 0° |
| Tempo nach der Kurve | 44 km/h (Grip-Verlust) | 105 km/h |
| Aufprall bei 200 km/h: Durchdringung | keine (Abstand 1,7 m) | keine (Abstand 0,8 m) |
| Tempo nach dem Aufprall | 7 km/h | 0 km/h |

**Wichtige Erkenntnisse:**

- **Variante A kippt mit dem Startwert Reifen-Haftung 10,5 um** (180° Neigung, Auto steht auf dem Dach). Erst mit 4 kippt es nicht mehr, verliert dann aber in der Kurve fast die Hälfte seiner Geschwindigkeit. Das Fahrverhalten reagiert stark auf eine einzige Größe, und die Abstimmung wäre aufwendig.
- **Variante B braucht eine Ausnahme:** Die Bodenreibung wird auf 0 gesetzt (Min-Regel). Sonst bremst die Reibung das Auto stärker, als die Beschleunigung es antreibt, und es kommt gar nicht erst in Fahrt.
- **Ein Fehler in B wurde beim Test gefunden:** Nach dem Aufprall fuhr das Auto rückwärts weiter, weil Gas bei negativer Geschwindigkeit nicht bremste. Behoben: Gas bremst bei Rückwärtsfahrt bis zum Stillstand. Echtes Rückwärtsfahren fehlt noch.

**Nicht gemessen:** Handbremse (Kriterium „kontrolliertes Rutschen“) und die Parameter-Unterschiede zwischen den Fahrzeugtypen. Beides ist Phase 1.

**Entscheidung: Variante A (Raycast), mit Haftung 4.** Stand nach Browser-Test durch den Projektinhaber.

Begründung: Im Browser-Test hat der Projektinhaber Variante A (Raycast) klar bevorzugt. Die Messungen in Node sprechen eher für B (B erfüllt alle Kriterien ohne Grip-Abstimmung). Die Entscheidung folgt dem Fahrgefühl im Browser, weil das Fahrgefühl die wichtigste Säule ist (`02-vision.md`, Abschnitt 5).

Bekannte Schwächen von A, die wir in Phase 1 nachbessern:

1. **Haftung ist empfindlich:** Bei 10,5 kippt das Auto in der Kurve um. Der Wert 4 verhindert das, kostet aber Tempo in der Kurve (100 → 44 km/h in der Messung).
2. **Lenkung ist nicht geschwindigkeitsabhängig:** Bei hohem Tempo wirkt Vollausschlag zu scharf. Eine Lenkgrenze nach Tempo wäre der nächste Schritt.
3. **Die Anzeige zeigt keine Federung und keine rotierenden Räder.** Das Fahrverhalten ist sichtbar, die Physik der Räder aber nicht.

Variante B (Arcade) bleibt im Code und ist mit `?variant=arcade` oder der Taste T erreichbar. Sie ist der Rückfall, falls A in Phase 1 nicht zu stabilisieren ist.

**Offen:** Die Messungen laufen headless in Node, das Fahrgefühl wurde im Browser beurteilt. Die Abstimmung der Haftung und Lenkung in Phase 1 ist der nächste Schritt.

### 7.3 Schaden und Missgeschicke

- Jedes Fahrzeug hat einen Zustand von 0–100 %.
- Crashes verringern den Zustand abhängig von der Aufprallgeschwindigkeit.
- 70–100 %: normal. 40–70 %: Lenkung und Griff bis zu 15 % schlechter. 1–40 %: zusätzlich Höchstgeschwindigkeit bis zu 25 % geringer, Rauch.
- **0 %: Fahrzeug bleibt liegen.** Es fährt nicht mehr, explodiert aber nicht. Der Spieler muss aussteigen. Ein eigenes Fahrzeug wird gegen eine Gebühr (Startwert 200 $) in die Werkstatt geschleppt.
- **Spieler zu Fuß angefahren:** Er fällt um und hat für 2 s keine Steuerung. Keine Lebensenergie.
- Reparatur in der Werkstatt: 10–50 % des Kaufpreises, je nach Schaden.

### 7.4 Ein- und Aussteigen

- Im Erstumfang **ohne Animation**: kurze Überblendung, Figur erscheint am Fahrzeug.
- Fahrzeuge: geparkte Autos (Phase 1) und Fahrzeuge an einer roten Ampel (ab Phase 3, Fahrer läuft davon).
- Ein Fahrzeug während der Fahrt anzuhalten und den Fahrer herauszuziehen, ist offen (Abschnitt 11).

### 7.5 Garage

- Der Spieler besitzt mehrere Fahrzeuge, die in der Garage stehen.
- Fahrzeugwechsel an der Garage. Das Fahrzeug erscheint dort.
- Fahrzeuge behalten ihren Schadenszustand.

---

## 8. Wirtschaft

Alle Beträge sind Richtwerte in einer fiktiven Währung (`$`).

| Punkt | Startwert |
|---|---|
| Startguthaben | 2.000 $ |
| Startfahrzeug | Kleinwagen (gebraucht, Zustand 80 %) |
| Missionseinnahmen | 300–2.000 $, im Mittel etwa 700 $ |
| Dauer einer Mission | 3–8 Minuten, im Mittel etwa 5 Minuten |
| Autopreise | 5.000–25.000 $ (Abschnitt 7.1) |
| Reparaturkosten | 10–50 % des Kaufpreises |
| Abschleppen | 200 $ |
| Festnahme | 10 % des Bargelds, mindestens 100 $ |
| Geschäfte (Phase 5) | Passives Einkommen, alle 60 s ein kleiner Betrag |

**Gegenrechnung:** Bei etwa 700 $ in etwa 5 Minuten verdient der Spieler etwa 140 $ pro Minute. Für die Limousine (6.000 $) fehlen ab Start 4.000 $. Das sind knapp 30 Minuten. Das passt zum Ziel „besseres Auto nach 20–30 Minuten“. Der Sportwagen (25.000 $) braucht etwa 2,5 Stunden. Reparaturen und Festnahmen verlängern beides. Die Werte werden nach den ersten Playtests in Phase 4 angepasst.

---

## 9. Missionen

### 9.1 Framework (ab Phase 4)

- Eine Mission ist ein Zustandsautomat mit Zuständen wie `bereit`, `aktiv`, `erfolgreich`, `fehlgeschlagen`.
- Trigger sind Zonen, Zeit, Ereignisse oder Fahrzeugstatus.
- Jede Mission hat Belohnung, Fehlschlag-Bedingungen (immer auch: Festnahme) und optional ein Zeitlimit.
- Missionen werden in `missions.json` beschrieben.

In Phase 2 gibt es genau einen Auftrag (Fahrzeugdiebstahl), fest verdrahtet. Das Framework entsteht in Phase 4 aus diesem Beispiel.

### 9.2 Missionstypen (MVP)

1. **Fahrzeugdiebstahl:** Ein bestimmtes Auto zu einem Ziel bringen.
2. **Paketlieferung:** Lieferung innerhalb eines Zeitlimits, mit Checkpoints.
3. **Personentransport:** Fahrgast aufnehmen, zum Ziel bringen. Bonus für Tempo, Abzug für Schaden.
4. **Zeitrennen:** Checkpoints in festgelegter Reihenfolge, Bestzeit.
5. **Flucht:** Mit 2 Sternen starten und die Polizei abschütteln.

---

## 10. Qualität

### 10.1 Budgets (Startwerte)

| Größe | Ziel |
|---|---|
| Download beim ersten Start | ≤ 15 MB (komprimiert) |
| Zeit bis spielbar | ≤ 10 s bei 50 Mbit/s |
| Bildrate | 60 FPS auf dem Referenzgerät, mindestens 45 FPS auf dem schwächeren Gerät |
| Draw Calls | ≤ 300 im Blickfeld |
| Dreiecke im Blickfeld | ≤ 400.000 |
| Aktive Passanten | ≤ 20 |
| Aktiver Verkehr | ≤ 15 |
| Aktive Polizei | ≤ 6 (bei 4–5 Sternen bis 10) |
| Speicher | Keine dauerhafte Zunahme über 10 Minuten Spielzeit |

Die Ist-Werte werden am Ende jeder Phase neben die Zielwerte geschrieben.

### 10.2 Asset-Pipeline

- Modelle als GLB, komprimiert mit Meshopt über `gltf-transform`.
- Texturen als KTX2, wenige gemeinsame Texturatlanten statt vieler Einzeltexturen.
- Gebäude und Straßenteile mit Instancing.
- Jede Quelle wird sofort in `LICENSES.md` eingetragen.

### 10.3 Automatisierte Tests

| Art | Werkzeug | Beispiele |
|---|---|---|
| Logik | Vitest | Fahndung (Auslöser, Abklingen, Festnahme), Wirtschaft, Schaden, Missionszustände |
| Physik ohne Browser | Vitest mit Rapier in Node | Beschleunigung 0–100 km/h, Bremsweg, kein Durchdringen einer Wand, Polizei erreicht ein Ziel |
| Smoke-Test | Playwright | Spiel startet, keine Konsolenfehler, Spielfigur bewegt sich nach Tastendruck |

Alle Tests laufen bei jedem Push in GitHub Actions. Rendering wird nicht automatisiert geprüft.

### 10.4 Playtests

- Checkliste je Phase, abgearbeitet vor jedem Abschluss.
- Ab Phase 1: einmal pro Woche 15 Minuten selbst spielen und Notizen schreiben.
- Ab Phase 2: Fluchtrunden zählen. Ziel: Bei 1–2 Sternen gelingt die Flucht in etwa 80 % der Fälle, bei 3 Sternen in etwa 50 %.
- Ab Phase 2: externe Tester über den Link auf GitHub Pages. Fragen: Was war unklar? Was war unfair? Wann hast du aufgehört?
- Phase 6: mindestens drei externe Tester spielen das ganze Spiel.

### 10.5 Speichern

- Gespeichert wird nur an **Speicherpunkten** (Apartment, Garage) und nur ohne Fahndung.
- Gespeichert werden: Geld, Fahrzeuge mit Zustand, Fortschritt der Aufträge, Freischaltungen, Einstellungen.
- Nicht gespeichert werden: Polizei, Verkehr, Passanten, Position außerhalb der Speicherpunkte.
- `localStorage` mit JSON und Versionsfeld. Ältere Versionen werden migriert, unbekannte abgelehnt.
- Ein Backup-Schlüssel hält den letzten gültigen Stand.
- Reset im Menü, Export und Import als Datei in Phase 6.

### 10.6 Barrierefreiheit

- Sterne und Sichtkontakt werden über Form und Symbol angezeigt, nicht nur über Farbe.
- Tastenbelegung frei änderbar (Phase 6).
- Kamerawackeln und Bewegungsunschärfe abschaltbar.
- Lautstärke getrennt für Musik, Effekte und Sirenen.

---

## 11. Offene Entscheidungen

### 11.1 Entschieden

| # | Frage | Entscheidung (2026-12-18) |
|---|---|---|
| 1 | Wie viele Stunden pro Woche stehen zur Verfügung? | **10 Stunden pro Woche.** Zeitschätzung in Abschnitt 12.2. |
| 2 | Lizenz für den Code? | **GPL-3.0** (wie im Projekt `benzin-preise`). Text in `LICENSE`. Details in Abschnitt 11.3. |
| 3 | Asset-Budget: kostenpflichtige Packs erlaubt? | **Nein.** Nur kostenfreie Assets, deren Lizenz die Weitergabe im Web erlaubt. Details in Abschnitt 11.3. |

### 11.2 Offen

| # | Frage | Bis wann | Standard, falls keine Antwort |
|---|---|---|---|
| 4 | Sprache der Oberfläche und Dialoge? | Vor Phase 1 | Deutsch. Texte liegen in `texts.json`, Englisch ist später möglich. |
| 5 | Schusswaffen ja oder nein? | Vor Phase 2 | Nein. |
| 6 | Passanten: bleibt es bei „fallen um und stehen auf“? | Vor Phase 3 | Ja. |
| 7 | Fahrer aus fahrenden Autos ziehen? | Vor Phase 3 | Nein. Nur geparkte Autos und Autos an roter Ampel. |
| 8 | Story ja oder nein? | Vor Phase 4 | Sandbox mit Missionen, Story als Option in Phase 6. |
| 9 | Link breit teilen (z. B. in Foren)? | Vor Phase 6 | Nur an Tester. Vor breiter Veröffentlichung Lizenzen, Impressum und Datenschutz prüfen. |

### 11.3 Lizenzen: Folgen der Entscheidungen

**Code unter GPL-3.0:**

- Wer das Spiel weitergibt oder verändert weitergibt, muss den Quellcode ebenfalls unter GPL-3.0 bereitstellen. Für ein öffentliches Repository ist das ohnehin erfüllt.
- Die geplanten Bibliotheken sind mit GPL-3.0 vereinbar: Three.js (MIT), Rapier (Apache-2.0), Vite, Vitest, Playwright und `lil-gui` (MIT bzw. Apache-2.0). Neue Abhängigkeiten werden vor der Aufnahme auf Vereinbarkeit geprüft.
- Quelldateien brauchen keinen eigenen Lizenzkopf. Es gilt die Lizenz in `LICENSE`.

**Assets nur kostenfrei:**

| Asset-Lizenz | Verwendung |
|---|---|
| CC0 (gemeinfrei) | Bevorzugt. Keine Pflichten. |
| CC-BY | Erlaubt. Namensnennung in `LICENSES.md` und im Abspann. |
| CC-BY-SA | Erlaubt. Namensnennung, Änderungen am Asset unter derselben Lizenz. |
| CC-BY-NC (nicht kommerziell) | Vermeiden. Schließt eine spätere kommerzielle Nutzung aus. |
| „Kostenlos, aber keine Weitergabe“ oder unklare Lizenz | Nicht verwenden. |
| Eigene Modelle und Platzhalter | Immer erlaubt. Lizenz wie der Code oder CC0, Festlegung in `LICENSES.md`. |

Assets sind keine Programmteile. Sie behalten ihre eigene Lizenz und werden in `LICENSES.md` getrennt vom Code aufgeführt.

**Folge für den Umfang:** Ohne kostenpflichtige Packs gibt es weniger Auswahl bei Fahrzeugen und Figuren. Der Low-Poly-Stil hilft: Einfache Fahrzeuge und Gebäude lassen sich mit vertretbarem Aufwand selbst in Blender bauen oder aus Grundformen im Code erzeugen. Die Stil-Probe in Phase 0 prüft, ob die verfügbaren freien Assets zusammenpassen.

---

## 12. Risiken und Zeitplan

### 12.1 Risiken

| Risiko | Wahrscheinlichkeit | Auswirkung | Gegenmaßnahme |
|---|---|---|---|
| Fahrgefühl stimmt nicht | Mittel | Hoch | Spike mit zwei Varianten in Phase 0, Tuning-Panel, Kriterien in Abschnitt 7.2. |
| Polizei wirkt unfair oder nervig | Hoch | Hoch | Fairness-Regeln (6.5), Sichtanzeige im HUD, Fluchtquoten messen, externe Tester ab Phase 2. |
| Kernschleife macht keinen Spaß | Mittel | Hoch | Phase 2 prüft genau das, bevor Verkehr, Missionen und Inhalte gebaut werden. Danach bewusste Entscheidung: weiter, ändern oder stoppen. |
| Scope-Ausweitung | Hoch | Hoch | Nicht-Ziele in `02-vision.md`. Neue Funktionen nur nach Phasenplan. |
| Architektur verwässert bei KI-gestützter Entwicklung | Mittel | Mittel | `CLAUDE.md` mit Regeln, kleine Commits, Tests als Leitplanke, Review vor jedem Phasenabschluss. |
| Asset-Lizenzen erlauben kein Web-Spiel | Mittel | Hoch | Lizenz-Audit in Phase 0, `LICENSES.md`, eigene Platzhalter. |
| Fahrzeugphysik instabil | Hoch | Mittel | CCD, vereinfachte Kollisionsformen, Physik-Tests in Node, Rücksetzen per Taste. |
| Ladezeit oder Performance reicht nicht | Mittel | Mittel | Budgets (10.1), Asset-Pipeline (10.2), Messung in jeder Phase. |
| Zu wenig Zeit | Hoch | Hoch | Kalibrierung nach Phase 0. Jede Phase endet spielbar und ist ein möglicher Endpunkt. |

### 12.2 Zeitplan

**Grundlage:** 10 Stunden pro Woche, eine Person, KI-gestützte Entwicklung, nur kostenfreie Assets.

Die Stunden unten sind **meine erste Schätzung**, nicht gemessen. Sie werden nach Phase 0 mit der tatsächlichen Geschwindigkeit kalibriert. Der Puffer beträgt 50 %.

| Phase | Stunden (Schätzung) | Wochen bei 10 h | Wochen mit Puffer | Hauptrisiko |
|---|---|---|---|---|
| 0 Fundament | 40–60 | 4–6 | 6–9 | Falsches Fahrzeugmodell |
| 1 Spielbare Grundlage | 50–80 | 5–8 | 8–12 | Fahrgefühl, Kamera, eigene Platzhalter-Modelle |
| 2 Kernschleife (Vertical Slice) | 60–100 | 6–10 | 9–15 | Fahndung macht keinen Spaß |
| 3 Lebende Straßen | 60–100 | 6–10 | 9–15 | Verkehr und Performance |
| 4 MVP | 80–130 | 8–13 | 12–20 | Anzahl der Systeme |
| 5 Lebendige Stadt | 80–130 | 8–13 | 12–20 | Performance, Inhalt |
| 6 Spieltiefe und Release | 100–160 | 10–16 | 15–24 | Inhalt und Politur |
| **Summe** | **470–760** | **47–76** | **70–114** | |

**Meilensteine** (Wochen mit Puffer, gezählt ab Beginn von Phase 0):

| Meilenstein | Nach Phase | Stunden | Wochen mit Puffer | Bei Start Anfang Januar 2027 etwa |
|---|---|---|---|---|
| Vertical Slice | 2 | 150–240 | 22–36 | Juni bis September 2027 |
| MVP | 4 | 290–470 | 44–70 | November 2027 bis Mai 2028 |
| Vollständiges Spiel | 6 | 470–760 | 70–114 | Mai 2028 bis März 2029 |

**Abgleich mit der Spezifikation:** Die Spezifikation nennt für das MVP 6–12 Wochen. Als Vollzeitwochen mit 40 Stunden gelesen sind das 240–480 Stunden. Das passt zu meiner Schätzung von 290–470 Stunden bis zum MVP. Bei 10 Stunden pro Woche werden aus diesen Wochen aber Monate.

**Folgen für die Planung:**

- **Das MVP ist ein vollwertiges Ziel.** Phase 5 und 6 sind eine Option, keine Pflicht. Nach dem MVP wird neu entschieden.
- **Der Entscheidungspunkt nach Phase 2 ist wichtiger geworden.** Er liegt nach etwa einem halben Jahr. Macht die Kernschleife dann keinen Spaß, wird das Konzept geändert, bevor weitere Monate investiert werden.
- **Arbeitsblöcke statt Häppchen:** Lieber zwei bis drei Blöcke von 3–5 Stunden pro Woche als viele einzelne Stunden. Jeder Block endet mit einem spielbaren `main` und grünem CI.
- **Fortschritt sichtbar machen:** Am Ende jedes Monats die gebuchten Stunden je Phase mit der Schätzung vergleichen. Liegt eine Phase mehr als 50 % über der Schätzung, wird der Umfang gekürzt, nicht die Qualität.
