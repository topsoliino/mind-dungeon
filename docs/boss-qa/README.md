# Mobile Bosskämpfe · Prüfstand vom 14.12.2026

## Ergänzung zu K16–K19 · 14.12.2026

[Stand ffa3296](https://github.com/topsoliino/mind-dungeon/commit/ffa32961dfb4346ed3711970c9d65b57cda3235d) · [Sieben Pfade bei Tag und Nacht](worlds.webp) · [Alle sieben Auftritte, Zugwahl und Treffer im mobilen Browser](arenas.mp4)

Chromium 158, 153 Node-Tests bestanden. Der Atlas-Test prüfte alle sieben Welten bei 320, 375, 390 und 430 px mit beiden Farbschemata. Der Bosslauf führte erneut durch alle sieben Siege und Niederlagen. Für die zusätzliche Aufnahme lief jede Welt mit Bewegung bei 390 × 844. Die Testseite lädt zwischen Welten neu, um den nächsten freigeschalteten Spielstand einzusetzen.

| Kriterium | Befund für alle sieben Welten |
|---|---|
| K16 · Bewegung | Auftritt im Browser mit und ohne Bewegung stichprobenweise automatisch geprüft. Unterschiedliche Reaktionen für Schutz und Schaden. Gelb bis die vollständige Bewegungsfolge je Boss mit beiden Einstellungen gesichtet ist. |
| K17 · Klarheit | Grün. Kurze Regeln, Zugfolgen an den Tasten, vollständige Hilfe auf Abruf. Keine wiederholten Pakettitel. |
| K18 · Charakter | Eigene Requisiten, Dialoge und Effekte. Gelb bis Angriff, Schutz und Finale aller sieben in direkten Vergleichen ohne Statustext geprüft sind. |
| K19 · Kulisse | Grün im lokalen Browsertest. Sieben Silhouetten, sieben Nachtpaletten, positionsstabile Pfade und pausierende Hintergrundbewegung außerhalb des Sichtfelds. |

Die ausstehenden Geräte- und Personentests aus dem vorherigen Durchlauf bleiben offen.

## Vorheriger Durchlauf K01–K15

**Keine Freigabe.** Getesteter Code [c847dba](https://github.com/topsoliino/mind-dungeon/commit/c847dba8a2f1c1589744a3c541e9fb7921552e46) auf Basis 4045165. [Qualitätsstandard](../BOSS_DESIGN_STANDARD.md) · [Konzepte](../BOSS_ARENAS.md) · [Bisheriger Kampf und neuer Einstieg](comparison.webp) · [Browseraufnahme Labor](lab.mp4).

## Ablauf und Ergebnisse

Lokales Chromium 158.0.8127.0 unter Linux mit Playwright, Touch-Emulation. Die App rendert das mitgelieferte KVT-Paket. Testadapter für Cloud-Speicher, sieben Paketkopien und synthetisch freigeschaltete Checkpoints. Kein Produktionskonto, kein Deployment. Jede Bildtafel zeigt oben Pfad, Auftritt, Frage und Treffer, unten Fehler, Finale, Sieg und Niederlage. Die Zeilen verlinken die tatsächlich aufgenommenen Ansichten. Die Zugfolgen sind separate Modelltests mit zwölf Karten, abwechselnd linker und rechter Zug, alle richtig.

| Boss und Bildtafel | Aufnahme | Zug 1 | Zug 2 | Abrufe bis Sieg | Soll und Ist im Browser |
|---|---|---|---|---:|---|
| [Behavioristen](0.webp) | 390 × 844 hell | Entladen auf 1 | Sicherung auf 0 | 9 | Sieg und Retry erreicht, Speicherfehler und Reload bestanden |
| [Galen](1.webp) | 320 × 568 dunkel +2 | Füllen auf 2 | Ausgleich auf 0 | 12 | Doppelter Zufluss, Sieg und Retry erreicht |
| [Lewin](2.webp) | 375 × 667 hell −2 | links geschützt | rechts zwei Schritte | 10 | Polsprung, Sieg und Retry erreicht |
| [Herzberg](3.webp) | 430 × 932 dunkel | Antrieb auf 2 | Wartung auf 3 | 8 | Höherer Lichtverbrauch, Sieg und Retry erreicht |
| [Hippocampus](4.webp) | 320 × 520 hell +2 | freier Abruf, 2 Perlen | Muschel auf 1 | 8 | Tiefsee, Sieg und Retry erreicht |
| [Roediger](5.webp) | 375 × 812 dunkel +2 | Ruhe schützt | Nähe übernimmt | 9 | Spiegelgarten, Sieg und Retry erreicht |
| [Piaget](6.webp) | 390 × 844 hell | Quadrat anbauen | zu Dreieck wechseln | 10 | Formwechsel, Sieg und Retry erreicht |

## Ampel je Begegnung

G = grün, Y = gelb. Für alle sieben gelten die unten genannten offenen Nachweise.

| Boss | 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Behavioristen | G | Y | G | G | G | Y | G | G | G | G | G | Y | Y | G | Y |
| Galen | G | Y | G | G | G | Y | G | G | G | G | G | Y | Y | G | Y |
| Lewin | G | Y | G | G | G | Y | G | G | G | G | G | Y | Y | G | Y |
| Herzberg | G | Y | G | G | G | Y | G | G | G | G | G | Y | Y | G | Y |
| Hippocampus | G | Y | G | G | G | Y | G | G | G | G | G | Y | Y | G | Y |
| Roediger | G | Y | G | G | G | Y | G | G | G | G | G | Y | Y | G | Y |
| Piaget | G | Y | G | G | G | Y | G | G | G | G | G | Y | Y | G | Y |

- K01, K05, K07, K10 und K14. 152 Node-Tests bestanden. Darunter beide Züge, Phasenschwellen, alte V2-Versuche, 1/2/3 Karten, veränderte Karten, Paketwechsel, doppelte Eingabe, XP und Artefakte. Die Auswahl vor der Bewertung ist ein flüchtiger Entwurf. Die Vorschau führt keine Buchung aus. Erst die Lernampel speichert Antwort und Kampf gemeinsam.
- K03, K04, K09 und K11. Sichtprüfung anhand des obigen Vergleichs, der sieben Bildtafeln und des Laborclips. Kurze Reaktionen der Requisiten und Umgebung, keine Audio- oder Vibrationspflicht. Nach einer Niederlage lassen sich die Lösungen der Fehlerkarten aufklappen. Erneut versuchen führt zur selben Etappe.
- K08. Single Choice, Multiple Choice, Freitext, Kurztext mit Kriterien und Bildzoom im Gesamtlauf. Keine eigene fachliche Bewertungslogik. Fehler werden bevorzugt nach zwei Zwischenkarten wiederholt, bei wenig Restmaterial früher. Drei verlorene Herzen oder sechs Fehler begrenzen den Versuch.
- K12. Layoutprüfungen je Boss bei 320, 375, 390, 430 und 1180 CSS-px, ohne horizontalen Seitenüberlauf. Ausgewählte Touchziele mindestens 44 px. Tastaturbedienung der Hilfe und Zugwahl, reduzierte Bewegung in den dunklen Szenarien. Ergänzend axe-core 4.10.3 bei +2 pt auf Auftritt, Frage und Fehleransicht aller sieben ohne gemeldete Verstöße für color-contrast, button-name, aria-valid-attr-value und aria-allowed-attr. Offen bleiben echte Bildschirmtastatur, Vorlesen mit VoiceOver und TalkBack sowie Geräte-Back und Safe Areas.
- Separat bestand der Atlas-Test bei allen vier mobilen Breiten. Lokaler Service Worker v53 lieferte die drei neuen Arena-Dateien und das Piaget-SVG nach Netztrennung mit HTTP 200. Offline-Speichern und echte Cloud-Synchronisation wurden dadurch nicht geprüft.

## Reproduktion

Im Repository mit Node, Python, Playwright und Chromium ausführen. Für Aufzeichnungen benötigt Playwright zusätzlich FFmpeg. CHROMIUM_PATH kann auf eine lokale Chromium-Installation zeigen.

```sh
node --test tests/*.test.mjs
python tests/atlas_browser.py
BOSS_SHOTS=/tmp/memento-boss RECORD=1 python tests/boss_browser.py
```

## Offener Test mit fünf Personen und zwei Geräten

1. K06 vor der ersten Antwort pro Arena prüfen. Ohne Erläuterung fragen, was beide Tasten bei Erfolg und Fehler bewirken. Mindestens vier von fünf erklären die Folge korrekt.
2. K02 nach je einer Begegnung prüfen. Die sieben Arenen ohne Text und Farbe in gemischter Reihenfolge zeigen. Mindestens vier Personen ordnen mindestens sechs Motive zu.
3. K15 mit dem alten Stand 4045165 und den sieben neuen Begegnungen durchführen. Reihenfolge je Person um zwei Positionen rotieren und bei jeder zweiten Person umkehren. Nach jedem Kampf Eigenständigkeit, Verständlichkeit, Fairness, Inszenierung und Spaß mit 1–5 bewerten. Median pro Dimension und Boss mindestens 4. Vier Personen müssen die Regel ohne Namen beschreiben können.
4. K12 und K13 auf iOS Safari und Android Chrome mit 60 Hz prüfen. Bei langen Karten scrollen, Hilfe mit Tastatur öffnen, Text eingeben, App pausieren und zurückkehren. Übergänge, Treffer und Scrollen in den Geräteprofilern aufzeichnen. Framezeit p95 höchstens 20 ms, lokale Eingabe bis sichtbarer Reaktion p95 höchstens 100 ms. Keine wiederkehrenden Aufgaben über 50 ms. Netzwerkspeichern getrennt messen.
5. Rohdaten je Person, Begegnung und Gerät anonymisiert festhalten. Bisher liegen keine externen Bewertungen oder Gerätetraces vor. Erst nach bestandenen Nachweisen freigeben und das Deployment gesondert prüfen.

```csv
Person,Reihenfolge,Boss,Motiv erkannt,Folge erklärt,Regel beschrieben,Eigenständigkeit,Verständlichkeit,Fairness,Inszenierung,Spaß,Kommentar
Gerät,OS,Browser,Boss,Frames p95 ms,Input p95 ms,Tasks über 50 ms,Speichern ms,Screenreader,Tastatur,Zurück,Trace
```
