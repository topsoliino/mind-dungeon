# The Infinite Machine

Ein browserbasiertes Singleplayer-Lernspiel: reduktionistischer Steampunk, Produktionsnetzwerke und zufällige Entitätenauswahl. Mind Dungeon wurde eingestellt. Dieses Repository ist die neue Entwicklungsbasis, noch kein spielbares MVP.

## Start

GitHub Pages: https://topsoliino.github.io/mind-dungeon/
Lokal: `python3 -m http.server 8000` im Repository-Root; dann http://localhost:8000.

## Struktur

- `index.html`: neutraler Einstieg für die neue Entwicklung.
- `src/learning/validate-pack.mjs`: isolierter Validator für bisherige JSON-Fragenpakete (Single Choice, Multiple Choice, Freitext, Abbildungen).
- `questions/`: vorhandenes Lernmaterial einschließlich Bilddateien.
- `supabase/public-config.json`: bisherige öffentliche Client-Konfiguration.
- `supabase/question-packs.schema.sql`: Referenz für die bestehende accountgebundene Lernpaket-Tabelle, **keine auszuführende Migration**.
- `docs/GAME-DESIGN.md`: bestätigtes Konzept, offene Regeln und MVP-Umfang.

## Lernmaterial und Bestandsdaten

Die bisherige Supabase-Datenbank, Auth-Konten und gespeicherte Fragenpakete bleiben unverändert. Die frühere Tabelle `question_packs` verwendet RLS und accountgebundene IDs. Die neue Anwendung hat noch keine Auth-/Cloud-Synchronisation. Browserdaten des alten Spiels werden nicht gelöscht; eine gezielte Übernahme der Lernpakete ist Teil der späteren Integration. Neue Gildenspielstände müssen eigene Schlüssel bzw. Tabellen verwenden und alte Charakterdaten nicht überschreiben.

Die alte SQL-Migrationskette bleibt im Git-Verlauf erhalten. Die SQL-Referenz in diesem Arbeitsstand nicht gegen die produktive DB anwenden; vor einer neuen Migration muss die vorhandene Migrationshistorie abgeglichen werden.

## Historie

Letzter Mind-Dungeon-Stand: `8dd1b045344e18bfca92bed9b595d51736fc9b4b`. Die alte Spielwelt, Assets, Atlanten, Blender-Tools, Koop-Backend, Render-Manifest und alten CI-Workflows gehören nicht mehr zum aktiven Quellbaum. Der Git-Verlauf wurde absichtlich nicht umgeschrieben.

## Prüfung

`node --test tests/learning.test.mjs` prüft die isolierte Fragenvalidierung.
