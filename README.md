# Small City (Arbeitstitel)

Ein kleines 3D-Open-World-Spiel für den Browser. Du bist neu in einer kompakten, lebendigen Stadt: Du fährst herum, nimmst Aufträge an, verdienst Geld, kaufst Autos und wirst von der Polizei gejagt. Die Polizei muss dich suchen, und du kannst dich verstecken.

> **Status: Konzeptphase (Revision 2).** Es gibt bisher Dokumente, aber noch keinen Code. Die Entwicklung beginnt mit Phase 0.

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

Noch nicht festgelegt. Die Belegung wird in Phase 0 als Datei angelegt und in Phase 6 im Spiel änderbar.

---

## Projektstruktur (geplant)

```
gta-los-elmos/
  README.md
  CLAUDE.md            Regeln für KI-gestützte Entwicklung (ab Phase 0)
  LICENSES.md          Lizenzen aller Assets (ab Phase 0)
  docs/                Vision, Plan, Phasen, Reviews
  src/                 Quellcode (ab Phase 0)
  data/                Stadt-Raster, Fahrzeuge, Missionen, Balancing, Texte (ab Phase 1)
```

---

## Erste Schritte

Sobald Phase 0 umgesetzt ist, wird das Projekt so gestartet:

```bash
npm install
npm run dev
```

Die Befehle existieren noch nicht. Sie werden beim Anlegen des Projekts in Phase 0 eingerichtet.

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
