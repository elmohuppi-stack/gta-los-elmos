# Spezifikations-Review: Small City

Stand: 2026-12-18
Geprüft: der eingefügte Konzepttext (Spielidee, Mechaniken, Technik, Phasen, Aufwandsschätzung).

> **Hinweis zu Revision 2:** Die Phasennummern in diesem Dokument beziehen sich auf die erste Fassung des Plans (Phasen 0–5). Seit Revision 2 gibt es die Phasen 0–6. Die Zuordnung steht in `05-plan-review.md`, Abschnitt 3. Einige Entscheidungen unten wurden in Revision 2 präzisiert, zum Beispiel die Fahndungsregeln und das Fahrzeugmodell.

---

## 1. Kurzfazit

Die Idee ist umsetzbar, wenn der Umfang hart begrenzt wird. Die Grundentscheidungen sind richtig: Low-Poly-Stil, eine kleine handgebaute Stadt, Three.js als Engine, und das Fahndungssystem als Kernmechanik.

Der Text hat aber Lücken, interne Widersprüche, Zahlen, die nicht zusammenpassen, und ungeklärte Rechte an Assets. Diese Punkte sollten vor dem Bau geklärt werden. Die Entscheidungen, die ich in den anderen Dokumenten getroffen habe, sind unten jeweils markiert.

---

## 2. Was gut ist

- **Scope-Reduktion:** Die Spezifikation nimmt GTA nicht als Vorlage für alles, sondern reduziert auf Stadt, Fahrzeuge, Fahndung und Missionen.
- **Systeme vor Grafik:** Der Text sagt klar, dass das Zusammenspiel der Systeme den Unterschied macht.
- **Begrenzte Stadt:** 4 × 4 Blöcke und 10–15 Fahrzeuge sind ein realistischer Erstumfang.
- **Technik passt:** Three.js, Rapier und Zustandsautomaten (FSM) sind für Browser und Umfang geeignet.
- **Phasen mit Ergebnissen:** Die Phasen 1–5 haben ein klares Ziel. Das ist die Grundlage für den Plan.
- **Ehrliche Einschätzung:** Der Text nennt Animation, Fahrphysik und KI-Fehler als Kostenfaktoren.

---

## 3. Befunde

### 3.1 Kritisch: vor dem Start klären

| # | Befund | Konsequenz und Vorschlag |
|---|---|---|
| K1 | **Der Quelltext enthält etwa 40 Link-Fragmente ohne Bezug zum Konzept.** Dazu gehören Bildverweise, Shop- und APK-Seiten, Steam-, Roblox-, Hitman-, Polygon-Gangster- und Pikabu-Links sowie Nachrichtenseiten. | Nicht als Referenz übernehmen. Stil-Referenzen müssen einzeln geprüft und mit Quelle dokumentiert werden. Die Links sind kein Teil der Spezifikation. |
| K2 | **Der Name „GTA“ ist eine Marke von Rockstar Games.** | Arbeitstitel **„Small City“** verwenden. Keine GTA-Namen, Logos, Städte (Vice City, Liberty City), Figuren, Musik oder Texte übernehmen. Der Begriff „GTA-like“ bleibt nur internes Vergleichsbild. *(Entscheidung: umgesetzt in allen Dokumenten.)* |
| K3 | **Die Lizenzen der Assets sind ungeklärt.** Genannt werden Superhive/Blender Market, Unreal-Marketplace-Packs, Cartoon-City-Packs und Steam-/GamePix-Assets. Viele Lizenzen erlauben keine Weitergabe im Web-Spiel. | Lizenz-Audit in Phase 0. Jede Asset-Quelle wird mit Lizenztyp in `LICENSES.md` erfasst. Im Zweifel eigene Platzhalter oder klar freie (z. B. CC0) Assets. *(Entschieden: nur kostenfreie Assets, siehe `03-plan.md`, Abschnitt 11.3.)* |
| K4 | **Zahlen widersprechen sich.** „4 × 4 Straßenblöcke“ und „4–5 Kreuzungen“ passen nicht zusammen: Ein 4 × 4-Blockraster hat 5 × 5 = 25 Kreuzungspunkte. | *(Entscheidung)* Das Raster 4 × 4 ist verbindlich. Kreuzungen werden daraus abgeleitet. Die Zahl „4–5“ wird als Anzahl der Ampelkreuzungen neu definiert oder gestrichen. |
| K5 | **Fahrzeugphysik widerspricht sich.** Abschnitt 2 sagt „vereinfachte Physik reicht“, Abschnitt 4 sagt „Physik-Engine einsetzen“. | *(Entscheidung)* Rapier mit einem Raycast-Fahrzeugmodell. Das Fahrverhalten wird über Parameter (Masse, Griff, Federung, Höchstgeschwindigkeit) abgestimmt, nicht über eigene Physik. |
| K6 | **Chunk-System wird als „erforderlich“ bezeichnet**, obwohl die Stadt nur 4 × 4 Blöcke groß ist. | *(Entscheidung)* Kein Chunk-System im Erstumfang. Es wird erst in Phase 4 geprüft, falls die Performance es verlangt. |
| K7 | **Die Grundsatzfrage bleibt offen** (GTA-3-Story oder Sandbox). Der Text empfiehlt Sandbox, Phase 5 setzt aber eine Story mit 10–15 Missionen voraus. | *(Entscheidung)* Sandbox als Kern. Eine leichte Missions-Story kommt als eigene Schicht in Phase 5. |
| K8 | **Kein Zeitbudget angegeben.** Die Schätzungen (Prototyp 1–3 Wochen, GTA-Light 4–8 Monate) setzen einen unbekannten Stundenumfang und „intensive KI-Unterstützung“ voraus. Sie sind nicht belegt. | Schätzung erst nach Klärung der Stunden pro Woche. Bis dahin sind die Zeitangaben nur Größenordnungen. Ich würde mit 50 % Puffer planen. Die Kalibrierung findet nach Phase 0 statt. |

### 3.2 Wichtig: in den Plan aufnehmen

| # | Befund | Vorschlag |
|---|---|---|
| W1 | **Zwei Systeme haben keine Phase:** das Schadenssystem mit Werkstatt (Abschnitt B) und Geschäfte als Einkommen (Abschnitt D). | Schaden in Phase 3 (mit Werkstatt), Geschäfte als Einkommen in Phase 4 (einfache Version) und Phase 5 (Besitz). |
| W2 | **„MVP“ wird doppelt verwendet:** Phase 1 heißt „MVP 1“, die Aufwandstabelle nennt „MVP mit Polizei und Missionen“. | *(Entscheidung)* Vertical Slice = Fahndungs-Loop (Phase 2). MVP = Missionen, Wirtschaft, Speichern (Phase 3). |
| W3 | **„Sichtverlust“ ist nicht definiert.** Das ist die Kernmechanik der Fahndung, aber es fehlt jede Regel. | *(Entscheidung)* Konkrete Startregeln mit Zahlen in `03-plan.md`, Abschnitt 6. Alle Werte sind Startwerte und müssen im Playtest abgestimmt werden. |
| W4 | **Fehlende Themen:** Audio (Motor, Sirenen, Musik, für das GTA-Gefühl wichtig), HUD, Steuerung, Zielplattform, Performance-Budget, Speicherformat, Testen. | In Plan und Phasen aufgenommen. |
| W5 | **Fünf-Sterne-Großfahndung mit Helikopter** ist ein eigenes Projekt (Flug-KI, Flugphysik, Assets). | Helikopter aus dem Erstumfang streichen. Sterne 4–5 nach Phase 4 als Straßensperren und Verstärkung, Helikopter optional. |
| W6 | **Verkehr:** „Wegfindung und Kreuzungen“ ist als hoch eingestuft. | MVP mit festen Spline-Routen auf Spuren. Freie Wegfindung nur, wenn sie gebraucht wird. |
| W7 | **Stadtdaten werden von Hand platziert.** Das ist für 20–30 Gebäude vertretbar, macht aber jede Änderung mühsam. | Stadt als Raster-Datei (JSON) mit einem Builder. Das ist ohne Mehraufwand erweiterbar. |
| W8 | **Plattform nicht festgelegt.** Mobile wird nicht erwähnt. | *(Entscheidung)* Nur Desktop-Browser (Chrome, Edge, Firefox; Safari nach Möglichkeit), Tastatur und Maus. Gamepad optional in Phase 4. |
| W9 | **Waffen sind nicht geklärt.** Der Text erwähnt keine Schusswaffen, GTA-Mechaniken aber schon. | *(Entscheidung)* Keine Schusswaffen im Erstumfang. Straftaten sind Fahrzeugdiebstahl, Crash mit Polizei und Flucht. Offene Frage an den Auftraggeber (siehe Plan, Abschnitt 11). |
| W10 | **Fußgänger-Anzahl ist unscharf.** „10–20 gleichzeitig“ und „viele autonome Fußgänger“ (schwer) passen nicht zusammen. | *(Entscheidung)* Maximal 20 aktive Fußgänger, feste Obergrenze, Rest wird nicht simuliert. |

### 3.3 Kleinigkeiten

- Titel wechseln zwischen „Small City – Open World“ und „GTA – Small City“. Verbindlich ist jetzt **Small City**.
- Die Stadtviertel nennen „4–6“ (Abschnitt 1) und „vier“ (Abschnitt 3C). *(Entscheidung: vier Viertel.)*
- Die Überschriften „Phase 1 – MVP 1“ und die Phasen 2–5 sind nicht einheitlich benannt. Die Phasen sind im Dokument `04-implementierungsphasen.md` neu nummeriert (Phase 0 bis 5).
- Die Schlussfrage zu Sandbox oder Story ist im Text vorhanden, der Button „Start Voice“ am Ende ist ein Überbleibsel der Oberfläche und hat keine Bedeutung für das Projekt.

---

## 4. Was in der Spezifikation fehlt

- **Steuerung:** Belegung von Tasten für Laufen, Fahren, Ein- und Aussteigen, Kamera, Pause.
- **Audio:** Motorgeräusche, Sirenen, Umgebung, Musik. Ohne Audio fehlt viel vom GTA-Gefühl.
- **Performance-Budget:** Zielbild, Draw Calls, Dreiecke, aktive NPCs.
- **Speichern:** Was wird gespeichert, Versionierung, Verhalten bei Fehlern.
- **Testen:** Wie werden Logik und Spielgefühl geprüft?
- **Akzeptanzkriterien** je Phase: Wann ist eine Phase fertig?
- **Rechtliches:** Lizenzen, Impressum und Datenschutz, falls das Spiel öffentlich gehostet wird.
- **Zeitbudget:** Stunden pro Woche.

Diese Punkte sind in `02-vision.md` und `03-plan.md` ergänzt.

---

## 5. Offene Fragen an dich

Stand 2026-12-18. Die Fragen 1 und 6 sind beantwortet, der Rest steht in `03-plan.md`, Abschnitt 11.2.

1. ~~Wie viele Stunden pro Woche stehen zur Verfügung?~~ **Entschieden: 10 Stunden pro Woche.**
2. Soll das Spiel eine Story haben (Phase 6), oder reicht Sandbox mit Missionen? *(offen)*
3. Sind Schusswaffen im Spiel erlaubt, oder nur Fahrzeug-Kriminalität? *(offen, Standard: nein)*
4. Welche Sprache für Oberfläche und Dialoge: Deutsch, Englisch oder beides? *(offen, Standard: Deutsch)*
5. Ist das Spiel nur lokal und privat, oder soll es öffentlich gehostet werden? *(Repository ist öffentlich, das Spiel selbst wird nur an Tester gegeben, bis Entscheidung 9 fällt.)*
6. ~~Asset-Budget und Code-Lizenz?~~ **Entschieden: nur kostenfreie Assets, Code unter GPL-3.0.**
