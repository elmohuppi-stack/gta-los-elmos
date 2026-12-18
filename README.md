# Small City (Arbeitstitel)

Ein kleines 3D-Open-World-Spiel für den Browser. Du bist ein Kleinkrimineller in einer kompakten, lebendigen Stadt: Du fährst herum, nimmst Aufträge an, verdienst Geld, kaufst Autos und wirst von der Polizei gejagt.

> **Status: Konzeptphase.** Es gibt bisher Dokumente, aber noch keinen Code. Die Entwicklung beginnt mit Phase 0.

Das Spiel gehört zum Genre der Open-World-Spiele mit Fahrzeugen und Fahndung. Es ist nicht mit Rockstar Games oder der GTA-Reihe verbunden. Namen, Figuren, Städte und Marken daraus werden nicht übernommen.

---

## Dokumente

| Dokument | Inhalt |
|---|---|
| [docs/01-spezifikation-review.md](docs/01-spezifikation-review.md) | Prüfung der ursprünglichen Spezifikation: Lücken, Widersprüche, offene Fragen |
| [docs/02-vision.md](docs/02-vision.md) | Was das Spiel sein soll: Erlebnis, Säulen, Stil, Nicht-Ziele |
| [docs/03-plan.md](docs/03-plan.md) | Umfang, Technik, Architektur, Fahndungssystem, Wirtschaft, Qualität, Risiken |
| [docs/04-implementierungsphasen.md](docs/04-implementierungsphasen.md) | Phasen 0 bis 5 mit Arbeitspaketen und Exit-Kriterien |

Die Dokumente bauen aufeinander auf. Lies zuerst die Vision, dann den Plan.

---

## Kurzbeschreibung

- **Stadt:** 4 × 4 Straßenblöcke, vier Viertel (Downtown, Wohnviertel, Industriegebiet, Vorstadt).
- **Fahren:** 6 Fahrzeugtypen mit unterschiedlichem Fahrverhalten, Garage, Werkstatt, Schaden.
- **Fahndung:** 0–5 Sterne, Polizei mit einfachen Zuständen, Sichtverlust und Verstecken.
- **Aufträge:** Fahrzeugdiebstahl, Lieferungen, Personentransport, Zeitrennen, Flucht.
- **Fortschritt:** Geld, bessere Autos, neue Viertel, später eine kleine Story.

Nicht geplant: Multiplayer, mobile Geräte, realistische Grafik, große offene Welt.

---

## Technik (geplant)

| Bereich | Werkzeug |
|---|---|
| Sprache | TypeScript |
| Build | Vite |
| 3D | Three.js |
| Physik | Rapier |
| Tests | Vitest |
| Oberfläche | HTML, CSS |
| Speichern | localStorage |

Details und Begründungen stehen in [docs/03-plan.md](docs/03-plan.md), Abschnitt 3.

---

## Zielplattform

- Aktuelles Chrome, Edge und Firefox (Safari nach Möglichkeit).
- Desktop mit Tastatur und Maus. Gamepad optional.
- Ziel: 60 FPS auf dem Referenzgerät.

---

## Steuerung

Noch nicht festgelegt. Die Belegung wird in Phase 0 als Datei angelegt und in Phase 5 einstellbar gemacht.

---

## Projektstruktur (geplant)

```
gta-los-elmos/
  README.md
  LICENSES.md          Lizenzen aller Assets (ab Phase 0)
  docs/                Vision, Plan, Phasen, Review
  src/                 Quellcode (ab Phase 0)
  data/                Stadt, Fahrzeuge, Missionen, Balancing (ab Phase 1)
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
- Der Code ist noch nicht lizenziert. Die Lizenz wird vor einer Veröffentlichung festgelegt.

---

## Offene Entscheidungen

Die vollständige Liste steht in [docs/03-plan.md](docs/03-plan.md), Abschnitt 11. Die wichtigsten:

- Stunden pro Woche für die Zeitplanung.
- Story oder reine Sandbox mit Missionen.
- Schusswaffen ja oder nein.
- Sprache der Oberfläche und Dialoge.
- Öffentliches Hosting oder nur lokal.
