# Vision: Small City

Arbeitstitel · Stand 2026-12-18 · Revision 2 · Status: Konzept

---

## 1. Logline

Du bist neu in einer kleinen, lebendigen Stadt und hältst dich mit kleinen Gaunereien über Wasser. Du fährst herum, nimmst Aufträge an, verdienst Geld, kaufst Autos und wirst von der Polizei gejagt. Die Polizei muss dich suchen, und du kannst dich verstecken. Alles läuft direkt im Browser.

---

## 2. Spielerlebnis

Das Ziel ist ein Moment, der sich so anfühlt:

> Ich bin in einem alten Kleinwagen unterwegs. Ein Auftrag führt mich quer durch die Stadt. Auf der Hauptstraße bemerkt mich eine Streife. Ich biege in eine Seitengasse, fahre in eine Garage, mache den Motor aus und warte. Die Sirene wird leiser, die Sterne verschwinden. Ich habe genug Geld für ein besseres Auto.

Daraus folgen vier Erlebnis-Anforderungen:

1. **Freiheit:** Man kann jederzeit einsteigen und fahren, auch ohne Auftrag.
2. **Reaktive Stadt:** Polizei, Verkehr und Passanten reagieren spürbar auf das, was man tut.
3. **Fahrgefühl:** Autos fühlen sich unterschiedlich an, und Fahren macht Spaß, auch ohne Ziel.
4. **Fortschritt:** Geld, bessere Autos und neue Viertel geben einen Grund weiterzuspielen.

---

## 3. Alleinstellungsmerkmal

Was Small City von anderen kleinen Browser-Fahrspielen unterscheidet:

- **Verstecken statt nur Davonfahren.** Die Polizei sieht nur, was sie sehen kann. Wer den Sichtkontakt bricht und sich versteckt, entkommt. Das macht die Stadt selbst zum Werkzeug: Gassen, Garagen, Tunnel.
- **Eine Stadt, die man kennt.** Die Stadt ist klein genug, um sie in wenigen Minuten zu durchqueren und nach einer Stunde auswendig zu können. Ortskenntnis ist ein Vorteil bei der Flucht.
- **Sofort spielbar.** Link öffnen, klicken, fahren. Keine Installation, kurze Ladezeit.

---

## 4. Spielschleifen

| Ebene | Dauer | Schleife |
|---|---|---|
| **Moment** | Sekunden | Fahren, ausweichen, abbiegen, Sichtkontakt brechen. |
| **Auftrag** | 3–8 Minuten | Auftrag annehmen, erledigen, dabei Fahndung riskieren, entkommen oder festgenommen werden, Belohnung bekommen. |
| **Fortschritt** | Stunden | Geld sparen, bessere Autos kaufen, Werkstatt nutzen, neue Viertel und Aufträge freischalten, später Story und Besitz. |

Die Moment-Schleife muss auch ohne Auftrag tragen. Wenn Fahren und Fliehen keinen Spaß machen, retten Missionen das Spiel nicht.

---

## 5. Säulen

| Säule | Bedeutung | Woran man es merkt |
|---|---|---|
| **Kompakte Freiheit** | Eine kleine Stadt mit vier Vierteln, die man in wenigen Minuten durchquert. | Man fährt ohne Ziel durch die Stadt und entdeckt Dinge. |
| **Reaktive Welt** | Polizei, Verkehr und Passanten reagieren auf den Spieler. | Eine bemerkte Straftat führt innerhalb von Sekunden zu einer sichtbaren Reaktion. |
| **Fahrgefühl** | Fahrzeuge unterscheiden sich klar. | Ein Sportwagen fühlt sich anders an als ein Transporter. |
| **Klare Progression** | Geld, Autos, Viertel. | Der Spieler kann immer ein nächstes Ziel benennen. |

Jede neue Funktion muss mindestens einer Säule dienen.

---

## 6. Zielgruppe

- Spieler, die Open-World-Spiele mit Fahrzeugen und Fahndung mögen, aber keine riesige Welt brauchen.
- Menschen, die im Browser ohne Installation spielen wollen, auch für eine kurze Runde.
- Das Projekt selbst: ein Lernprojekt für 3D im Browser mit KI-gestützter Entwicklung.

---

## 7. Stil

- **Grafik:** Stilisierter Low-Poly-Look mit klaren Silhouetten, gute Beleuchtung, Schatten und Atmosphäre. Das ist wichtiger als Detailgrad.
- **Farbe:** Jedes Viertel hat eine eigene Farbwelt (Downtown kühl und hell, Wohnviertel warm, Industrie grau-orange, Vorstadt grün-gelb). Das hilft bei der Orientierung.
- **Fahrzeuge:** Erkennbar an Form und Farbe, damit man sie schon von Weitem unterscheidet. Polizeifahrzeuge sind immer klar erkennbar.
- **Sound:** Motor, Reifen, Sirenen, Umgebung und eine kleine Musikauswahl gehören zum Erlebnis, nicht zum Nachtrag.

---

## 8. Ton und Inhaltsgrenzen

Leicht überzeichnet, nicht ernst. Kriminalität ist Fiktion in einer erfundenen Stadt. Die folgenden Punkte sind Standardentscheidungen. Sie können geändert werden, aber nur bewusst (siehe `03-plan.md`, Abschnitt 11).

| Thema | Standard |
|---|---|
| Tod | Gibt es nicht. Das Scheitern ist die **Festnahme**. |
| Lebensenergie | Keine im Erstumfang. |
| Passanten | Springen zur Seite. Bei Kontakt fallen sie um und stehen wieder auf. Keine Verletzungen. |
| Schusswaffen | Keine im Erstumfang. Straftaten laufen über Fahrzeuge. |
| Explosionen | Fahrzeuge explodieren nicht. Ein kaputtes Auto bleibt liegen und raucht. |
| Orientierung Alter | Etwa ab 12 Jahren. Das ist eine Orientierung für den Ton, keine offizielle Einstufung. |

---

## 9. Inhalt und Welt

- **Erfundene Stadt** mit Namen, die keine echte Stadt und keine Marke nachbildet.
- **Vier Viertel:** Downtown, Wohnviertel, Industriegebiet, Vorstadt.
- **Orte:** 2 Tankstellen, 1 Werkstatt, 1 Garage, 1 Apartment, 1 Polizeistation.
- **Verstecke:** Gassen, Garage, Tiefgarage oder Unterführung. Jedes Viertel hat mindestens ein Versteck.
- **Figuren:** Ein Auftraggeber im MVP, später zwei bis drei Figuren für die Story.

---

## 10. Nicht-Ziele

Diese Punkte sind bewusst **nicht** Teil des Projekts. Sie können später nur durch eine bewusste Entscheidung dazukommen.

- Multiplayer.
- Realistische Grafik.
- Mobile Geräte und Touch-Steuerung.
- Große offene Welt oder Chunk-Streaming.
- Realistische Fahrphysik.
- Freie Wegfindung für den gesamten Verkehr.
- Innenräume außer wenigen Gebäuden.
- Speichern an jeder beliebigen Stelle.
- Echte Marken, Städte, Fahrzeugmodelle oder Musik.

---

## 11. Erfolgskriterien

Das Projekt ist gelungen, wenn:

1. **Schnell da:** Nach dem Öffnen des Links ist das Spiel in höchstens 10 Sekunden spielbar.
2. **Läuft flüssig:** 60 FPS auf dem Referenzgerät in aktuellem Chrome, Edge oder Firefox (Details in `03-plan.md`, Abschnitt 10).
3. **Vollständiger Zyklus:** Auftrag annehmen, erledigen, Geld verdienen, Auto kaufen, Fahndung erleben, entkommen. Das dauert höchstens 15 Minuten.
4. **Flucht ist fair:** Spieler sagen nach einer Festnahme eher „mein Fehler“ als „unfair“.
5. **Freies Fahren macht Spaß:** Ein Tester fährt 10 Minuten ohne Auftrag und bleibt freiwillig.
6. **Stabil:** Spielstand bleibt nach Neuladen erhalten, keine Blocker-Bugs in der Abnahme-Checkliste.

---

## 12. Leitprinzipien

1. **Kernschleife zuerst.** Erst einmal Auftrag, Fahndung und Belohnung komplett spielbar machen, dann in die Breite gehen.
2. **Scope-Disziplin.** Jede neue Funktion muss einer Säule dienen und in eine Phase passen. Sonst kommt sie in die Nicht-Ziele oder später.
3. **Daten statt Code.** Stadt, Fahrzeuge, Missionen, Texte und Balancing liegen in Dateien, nicht fest im Code.
4. **Früh spielen, früh zeigen.** Ab Phase 0 gibt es eine spielbare Version im Netz. Ab Phase 2 spielen andere mit.
5. **Ehrlich messen.** Performance, Ladezeit und Spielgefühl werden gemessen und nicht nur geschätzt.

---

## 13. Offene Fragen

Die vollständige Liste steht in `03-plan.md`, Abschnitt 11. Die wichtigsten für die Vision:

- Soll es eine Story geben, oder reicht Sandbox mit Missionen?
- Bleiben die Inhaltsgrenzen aus Abschnitt 8 so (keine Waffen, keine Verletzungen)?
- Welche Sprache für Spielinhalte?
