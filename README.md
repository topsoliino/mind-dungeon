# Memento – Neustart
Strategisches Singleplayer-Lernspiel, inspiriert von Stratego. Der frühere Gildenaufbau ist im Branch `archive/memento-guild` archiviert.
 
## Aktueller Stand
Hauptmenü, Account, Fragenpakete, Fortschritt, Einstellungen und eigenständige Karteikartenübung. Phase 01: mobile Stratego-Schlacht gegen einen einfachen regelbasierten Gegner, eine Lernkarte alle drei eigenen Züge und fünf taktische Fähigkeiten. Verbesserte KI und Kampagne folgen.
Bestehende Cloud-Accounts, Fragenpakete, Lernfortschritte und alte Gildendaten bleiben erhalten. Keine Datenbankmigration erforderlich. Die Übung schreibt ausschließlich den Lernfortschritt, Fragenpaketauswahl ausschließlich die aktiven Paket-IDs.

## Entwicklung
Lokal: `python3 -m http.server 8000`, dann /beta/.
Tests: `node --test tests/*.test.mjs`.
Spiel: https://topsoliino.github.io/mind-dungeon/beta/
Design: docs/GAME-DESIGN.md.

Phase 02: probabilistische Gegner-KI, geschützte Flagge, öffentliche Verlusthistorie und drei Schwierigkeitsstufen.

Phase 04.5/04.6: Painted War Table — [Styleguide](docs/STYLEGUIDE.md), zentrale Design-Tokens und gemeinsame SVG-Illustrationen.

Zwischenphase: kleine Kartenstapel ohne Sackgasse, gemeinsame Rundenauswertung, Figureninfo und Mission 01 (separat speicherbar).
