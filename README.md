# Small City (Arbeitstitel)

Ein kleines 3D-Open-World-Spiel für den Browser. Du bist neu in einer kompakten, lebendigen Stadt: Du fährst herum, nimmst Aufträge an, verdienst Geld, kaufst Autos und wirst von der Polizei gejagt. Die Polizei muss dich suchen, und du kannst dich verstecken.

> **Status: Phase 0 (Fundament) weitgehend umgesetzt.** Es gibt eine Testszene mit zwei Fahrzeugmodellen, Tests und ein CI. Das Spiel ist noch nicht spielbar. Die offenen Punkte stehen in [docs/04-implementierungsphasen.md](docs/04-implementierungsphasen.md).

Das Spiel gehört zum Genre der Open-World-Spiele mit Fahrzeugen und Fahndung. Es ist nicht mit Rockstar Games oder der GTA-Reihe verbunden. Namen, Figuren, Städte und Marken daraus werden nicht übernommen.

---

## Dokumente

| Dokument | Inhalt |
|---|---|
| [docs/02-vision.md](docs/02-vision.md) | Was das Spiel sein soll: Erlebnis, Spielschleifen, Säulen, Ton, Nicht-Ziele |
| [docs/03-plan.md](docs/03-plan.md) | Umfang, Technik, Architektur, Fahndung, Fahrzeuge, Wirtschaft, Qualität, Risiken |
| [docs/04-implementierungsphasen.md](docs/04-implementierungsphasen.md) | Phasen 0 bis 6 mit Arbeitspaketen und Exit-Kriterien |
| [docs/01-spezifikation-review.md](docs/01-spezifikation-review.md) | Prüfung der ursprünglichen Spezifikation |
| [docs/05-plan-review.md](docs/05-plan-review.md) | Kritische Prüfung der ersten Planfassung und Änderungen in Revision 2 |

Lies zuerst die Vision, dann den Plan, dann die Phasen. Die beiden Reviews erklären, warum der Plan so aussieht.

---

## Kurzbeschreibung

- **Stadt:** 4 × 4 Straßenblöcke, vier Viertel (Downtown, Wohnviertel, Industriegebiet, Vorstadt), Verstecke in jedem Viertel.
- **Fahren:** 6 Fahrzeugtypen mit unterschiedlichem Fahrverhalten, Garage, Werkstatt, Schaden.
- **Fahndung:** Sterne, Polizei mit Sichtprüfung, Suche, Verstecken und Festnahme. Kein Tod, keine Schusswaffen im Erstumfang.
- **Aufträge:** Fahrzeugdiebstahl, Lieferungen, Personentransport, Zeitrennen, Flucht.
- **Fortschritt:** Geld, bessere Autos, neue Viertel, später eine kleine Story.

Nicht geplant: Multiplayer, mobile Geräte, realistische Grafik, große offene Welt.

---

## Phasen

| Phase | Ergebnis |
|---|---|
| 0 Fundament | Fahrzeugmodell entschieden, Werkzeuge, CI und Deployment |
| 1 Spielbare Grundlage | Zu Fuß und mit drei Autos durch die Stadt |
| 2 Kernschleife | Ein Auftrag mit Fahndung, Flucht oder Festnahme und Geld |
| 3 Lebende Straßen | Verkehr, Passanten, Schaden, Audio |
| 4 MVP | Fünf Missionstypen, Wirtschaft, Garage, Speichern |
| 5 Lebendige Stadt | Tag und Nacht, Zufallsereignisse, Fahndung bis 5 Sterne |
| 6 Spieltiefe und Release | Story, Besitz, Balancing, Politur |

---

## Technik (geplant)

| Bereich | Werkzeug |
|---|---|
| Sprache | TypeScript |
| Build | Vite |
| 3D | Three.js |
| Physik | Rapier |
| Tests | Vitest, Playwright |
| CI und Hosting | GitHub Actions, GitHub Pages |
| Oberfläche | HTML, CSS |
| Speichern | localStorage |

Details und Begründungen stehen in [docs/03-plan.md](docs/03-plan.md), Abschnitt 3.

---

## Zielplattform

- Aktuelles Chrome, Edge und Firefox (Safari nach Möglichkeit).
- Desktop mit Tastatur und Maus. Gamepad optional.
- Ziel: spielbar nach höchstens 10 Sekunden, 60 FPS auf dem Referenzgerät.

---

## Steuerung

Stand Phase 0 (Testszene):

| Taste | Funktion |
|---|---|
| W / Pfeil hoch | Gas |
| S / Pfeil runter | Bremse |
| A, D / Pfeil links, rechts | Lenken |
| Leertaste | Handbremse |
| R | Auto zurücksetzen |
| F3 | Debug-Anzeige (FPS, Draw Calls, Dreiecke) |

Die endgültige Belegung kommt in Phase 1 als Datei und ist in Phase 6 im Spiel änderbar.

---

## Projektstruktur (geplant)

```
gta-los-elmos/
  README.md
  CLAUDE.md            Regeln für KI-gestützte Entwicklung
  LICENSE, LICENSES.md Lizenz des Codes und Lizenzen der Abhängigkeiten und Assets
  docs/                Vision, Plan, Phasen, Reviews
  src/                 Quellcode (engine, physics, vehicles, render)
  tests/               Logik-, Physik- und Browser-Tests
  data/                Stadt-Raster, Fahrzeuge, Missionen, Balancing, Texte (ab Phase 1)
```

---

## Erste Schritte

Voraussetzung: Node.js 22 (siehe `.nvmrc`).

```bash
npm install
npm run dev          # Entwicklungsserver
npm run typecheck    # Typprüfung
npm test             # Logik- und Physik-Tests
npm run build        # Produktionsbuild in dist/
npx playwright install chromium   # einmalig, für den Browser-Test
npm run test:e2e     # Browser-Test gegen den Build (vorher npm run build)
```

Im Entwicklungsmodus gibt es ein Tuning-Panel für die Fahrzeugwerte. Standard ist das Raycast-Modell (A). Mit der Taste T oder `?variant=arcade` wechselst du zum Arcade-Modell (B).

---

## Lizenzen und Assets

- Jede verwendete Quelle (3D-Modelle, Texturen, Musik, Geräusche, Schriften) wird in `LICENSES.md` erfasst.
- Assets mit Lizenz, die eine Weitergabe im Web-Spiel nicht erlaubt, werden nicht verwendet.
- **Code:** GPL-3.0, siehe [LICENSE](LICENSE).
- **Assets:** nur kostenfreie, mit eigener Lizenz. Erlaubte Lizenzen und Folgen stehen in [docs/03-plan.md](docs/03-plan.md), Abschnitt 11.3.

---

## Zeitplan

Grundlage: 10 Stunden pro Woche, eine Person. Erste Schätzung (nicht gemessen, wird nach Phase 0 kalibriert):

| Meilenstein | Stunden | Wochen mit 50 % Puffer |
|---|---|---|
| Vertical Slice (Phase 2) | 150–240 | 22–36 |
| MVP (Phase 4) | 290–470 | 44–70 |
| Vollständiges Spiel (Phase 6) | 470–760 | 70–114 |

Details in [docs/03-plan.md](docs/03-plan.md), Abschnitt 12.2.

---

## Offene Entscheidungen

Entschieden sind Stundenbudget, Code-Lizenz und Asset-Budget. Offen sind unter anderem Story, Schusswaffen und Sprache. Die Liste steht in [docs/03-plan.md](docs/03-plan.md), Abschnitt 11.
