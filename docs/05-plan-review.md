# Plan-Review (Revision 2)

Stand: 2026-12-18
Geprüft: `02-vision.md`, `03-plan.md`, `04-implementierungsphasen.md` in der ersten Fassung.

Dieses Dokument hält fest, was an der ersten Fassung schwach war und was in Revision 2 geändert wurde. Die Änderungen sind bereits in die anderen Dokumente eingearbeitet.

---

## 1. Kurzfazit

Die erste Fassung hatte eine gute Grundlage, aber drei echte Schwächen:

1. **Der „Vertical Slice“ war falsch geschnitten.** Phase 2 baute ein Thema in die Breite (Polizei, Verkehr, Passanten, Audio), statt die Kernschleife einmal komplett durchzuziehen. Ob das Spiel Spaß macht, hätte man erst nach Phase 3 gewusst.
2. **Es fehlten Fail-States.** Was passiert bei einer Festnahme? Wenn das Auto kaputt ist? Wenn der Spieler überfahren wird? Nichts davon war definiert, und doch hängt fast jedes System daran.
3. **Eine Regel hätte die Sandbox kaputtgemacht.** Jeder Fahrzeugdiebstahl gab sofort einen Stern. In einem Spiel, in dem man ständig Autos wechselt, wäre man dauernd auf der Flucht.

Dazu kamen überladene Phasen, fehlende Browser-Themen (Ladezeit, Pointer Lock, Audio-Autoplay) und ein öffentliches Repository ohne Lizenz.

---

## 2. Befunde und Änderungen

### 2.1 Kritisch

| # | Befund | Änderung in Revision 2 |
|---|---|---|
| R1 | **Vertical Slice falsch geschnitten.** Phase 2 enthielt Fahndung, Verkehr, Passanten und Audio, aber keinen Auftrag und kein Geld. Die Kernschleife (Auftrag, Fahndung, Flucht, Belohnung) war erst nach Phase 3 spielbar. | Phase 2 ist jetzt die **Kernschleife mit einem einzigen Auftrag**: Diebstahl, Fahndung 0–3, Flucht oder Festnahme, Geld. Verkehr und Passanten bekommen eine eigene Phase 3. Die Phasen gehen jetzt von 0 bis 6. |
| R2 | **Keine Fail-States.** Festnahme, liegengebliebenes Fahrzeug und angefahrener Spieler waren nicht definiert. | Neue Regeln in `03-plan.md`, Abschnitt 6.6 (Festnahme) und 7.3 (Fahrzeug liegengeblieben, Spieler angefahren). Kein Tod, keine Lebensenergie im Erstumfang. |
| R3 | **Diebstahl gab immer einen Stern.** In einer Sandbox mit häufigem Fahrzeugwechsel wäre man dauerhaft gesucht. | Diebstahl zählt nur, wenn er **bemerkt** wird: Polizei sieht es, oder eine Alarmanlage geht los (Startwert 30 % bei geparkten Autos). |
| R4 | **Phasen überladen.** Phase 2 hatte 14 Arbeitspakete, Phase 3 hatte 10 Systeme. Beide wären keine überschaubaren Abschnitte gewesen. | Neuer Schnitt in 7 Phasen (0–6). Jede Phase hat höchstens ein großes neues System. |
| R5 | **Kein Lade- und Downloadbudget.** Für ein Browserspiel entscheidet die Ladezeit, ob jemand überhaupt spielt. | Budget in `03-plan.md`, Abschnitt 10.1: höchstens 15 MB beim ersten Laden, spielbar nach höchstens 10 s. Asset-Pipeline mit Kompression (Meshopt, KTX2). |
| R6 | **Öffentliches Repository ohne Lizenz.** Ohne Lizenz darf niemand den Code nutzen, auch nicht für Beiträge. | Entschieden: **GPL-3.0** für den Code (`LICENSE`), Assets behalten ihre eigene Lizenz. Folgen in `03-plan.md`, Abschnitt 11.3. |

### 2.2 Wichtig

| # | Befund | Änderung in Revision 2 |
|---|---|---|
| R7 | **Speichern an jeder Stelle** hätte bedeutet, Fahndung, Polizei und NPCs zu serialisieren. | Speichern nur an **Speicherpunkten** (Apartment, Garage) und nur ohne Fahndung. Gespeichert werden nur Geld, Besitz, Fortschritt und Fahrzeugzustand. |
| R8 | **Fahndungsregeln unklar.** Laufen Suche und Abklingen gleichzeitig? Was passiert, wenn die Polizei den Spieler wiedersieht? „Crash mit Polizei“ und „gezielt gerammt“ sind technisch nicht zu unterscheiden. „Zu schnell“ hatte keine Grenze. | Regeln präzisiert in `03-plan.md`, Abschnitt 6: zwei Auslöser zusammengelegt, Raserei-Grenze 90 km/h, Abklingen startet 5 s nach Sichtverlust, Wiedersehen setzt den Timer zurück. |
| R9 | **Inkonsistenz in Phase 1.** Das Exit-Kriterium verlangte einen Vergleich von drei Fahrzeugen, gebaut wurde nur der Kleinwagen. Ampeln standen in Phase 1, obwohl es noch keinen Verkehr gab. | Phase 1 baut drei Fahrzeugtypen. Ampeln wandern in Phase 3 zum Verkehr. |
| R10 | **Fahrzeugmodell nicht geprüft.** Das Raycast-Fahrzeug von Rapier wurde gesetzt, ohne Alternative und ohne Kriterien. Das Fahrgefühl ist aber die wichtigste Säule. | Phase 0 enthält einen **Spike** mit zwei Varianten (Rapier-Raycast-Fahrzeug, eigenes Arcade-Modell mit Rapier nur für Kollisionen), Timebox und messbaren Kriterien. |
| R11 | **Animationskosten unterschätzt.** Ein- und Aussteigen mit Animation, Laufen, Springen kosten viel Zeit. | Ein- und Aussteigen im Erstumfang ohne Animation (kurze Überblendung). Spielfigur mit einem fertigen Animationsset (Idle, Gehen, Rennen, Springen). |
| R12 | **Keine Entwicklungswerkzeuge.** Ohne Debug-Befehle und Live-Tuning dauert jeder Playtest zu lange. | Phase 0 enthält Debug-Befehle (Teleport, Sterne setzen, Geld setzen, Zeit setzen) und ein Tuning-Panel für Fahrzeug- und Fahndungswerte. |
| R13 | **Browser-Eigenheiten fehlten:** Pointer Lock für die Maus, Audio darf erst nach einer Nutzeraktion starten, Tab-Wechsel erzeugt einen großen Zeitsprung. | Neuer Abschnitt in `03-plan.md`, Abschnitt 2.2. |
| R14 | **Tests zu schwach.** Rapier läuft auch in Node. Fahr- und Polizeiverhalten lassen sich deshalb ohne Browser testen. Ein Test, ob das Spiel überhaupt startet, fehlte. | Physik-Tests ohne Browser (Beschleunigung, Bremsweg, Polizei findet Ziel), Smoke-Test im Browser im CI. |
| R15 | **Risiken der KI-gestützten Entwicklung fehlten.** Bei vielen kleinen KI-Änderungen verwässert die Architektur leicht. | `CLAUDE.md` mit Architekturregeln, Befehlen und Definition of Done in Phase 0. Kleine Commits, Tests als Leitplanke. Neues Risiko im Plan. |
| R16 | **Feedback kam zu spät.** Externe Tester waren erst in Phase 5 vorgesehen. | Automatisches Deployment auf GitHub Pages ab Phase 0. Externe Tester ab der Kernschleife (Phase 2). |

### 2.3 Kleiner

| # | Befund | Änderung in Revision 2 |
|---|---|---|
| R17 | Stadt als JSON von Hand zu pflegen ist mühsam. | Stadt als **Text-Raster** (ein Zeichen pro Feld), das der Builder liest. Ein Karteneditor wie Tiled ist später möglich. |
| R18 | Texte wären fest im Code gelandet. | Alle Texte von Anfang an in einer Textdatei. Das kostet nichts und hält eine Übersetzung offen. |
| R19 | Die Wirtschaftswerte waren nicht gegengerechnet. | Rechnung in `03-plan.md`, Abschnitt 8. Das Ziel „besseres Auto nach 20–30 Minuten“ passt zu den Werten. |
| R20 | Barrierefreiheit fehlte. | Sterne nicht nur über Farbe, Tastenbelegung frei, Kamerawackeln abschaltbar. |
| R21 | Die Vision hatte keine Spielschleifen und kein Alleinstellungsmerkmal. | Neue Abschnitte in `02-vision.md`. |
| R22 | Ton und Inhaltsgrenzen waren unklar (Passanten überfahren, Waffen, Tod). | Neuer Abschnitt in `02-vision.md` mit Standardentscheidungen und offenen Fragen. |

---

## 3. Neuer Phasenschnitt

| Alt (Revision 1) | Neu (Revision 2) |
|---|---|
| 0 Fundament | 0 Fundament (plus Fahrzeug-Spike, Werkzeuge, Deployment) |
| 1 Spielbare Grundlage | 1 Spielbare Grundlage (drei Fahrzeuge, ohne Ampeln) |
| 2 Fahndung (Vertical Slice) | 2 Kernschleife (Vertical Slice: ein Auftrag, Fahndung, Festnahme, Geld) |
| (Teil von 2) | 3 Lebende Straßen (Verkehr, Passanten, Audio, Schaden) |
| 3 MVP | 4 MVP (Missionen, Wirtschaft, Garage, Speichern) |
| 4 Lebendige Stadt | 5 Lebendige Stadt |
| 5 Spieltiefe und Release | 6 Spieltiefe und Release |

---

## 4. Was ich bewusst nicht geändert habe

- **Technik-Stack:** Three.js, Rapier, TypeScript und Vite bleiben. Nur das Fahrzeugmodell wird in Phase 0 geprüft.
- **Umfang der Stadt:** 4 × 4 Blöcke und vier Viertel bleiben.
- **Zeitangaben nur als Schätzung:** Mit den 10 Stunden pro Woche gibt es jetzt Stunden und Wochen je Phase (`03-plan.md`, Abschnitt 12.2). Sie sind nicht gemessen und werden nach Phase 0 kalibriert.
