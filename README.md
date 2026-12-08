# Memento – Neustart
Strategisches Singleplayer-Lernspiel, inspiriert von Stratego. Der frühere Gildenaufbau ist im Branch `archive/memento-guild` archiviert.
 
## Aktueller Stand
Hauptmenü, Account, Fragenpakete, Fortschritt, Einstellungen und eigenständige Karteikartenübung. Das neue Schlachtsystem ist noch nicht implementiert.
Bestehende Cloud-Accounts, Fragenpakete, Lernfortschritte und alte Gildendaten bleiben erhalten. Keine Datenbankmigration erforderlich. Die Übung schreibt ausschließlich den Lernfortschritt, Fragenpaketauswahl ausschließlich die aktiven Paket-IDs.

## Entwicklung
Lokal: `python3 -m http.server 8000`, dann /beta/.
Tests: `node --test tests/*.test.mjs`.
Spiel: https://topsoliino.github.io/mind-dungeon/beta/
Design: docs/GAME-DESIGN.md.
