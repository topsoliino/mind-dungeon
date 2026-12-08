# Memento – Lernen zuerst
Mobile-first Lernapp für Psychologie, installierbar als Progressive Web App (PWA). Karteikarten sind die Kernmechanik, Gamification ist optional. Keine Rückkehr zu Stratego, Match-3 oder Ressourcenwirtschaft.

## Produkt und Roadmap
- Phase 1: Konto, bestehende JSON-Fragenpakete und Bilder, Themenwahl, Lernampel mit zeitbasierter Wiederholung, Markieren/Bearbeiten, markierte Karten, einfache Statistik, PWA.
- Phase 2: konfigurierbare Prüfungssimulation, offene Kurztexte und Audio mit Transkription und kriteriumsbasierter KI-Bewertung; manuelle Korrektur.
- Phase 3: Wochenliga nach sinnvoll bearbeiteten Karten, Lernziele, Streaks, emotionale eigene Maskottchen.
- Phase 4: optionaler Lernpfad mit Checkpoints und Bossen: richtig = Boss verliert LP, falsch = Spieler verliert LP; kein Verlust des Lernfortschritts.
Alle Modi teilen dieselbe Kartenidentität und Lernhistorie.

## Technik
Statisches HTML/CSS/ES-Module, bestehender Supabase-Cloud-Adapter und JSON-Schema bleiben erhalten. Keine Datenbankmigration für Phase 1. Neue Lernmetadaten additiv in progress; bestehende Felder und Spielstände niemals überschreiben. Bearbeitungen als persönliche Overrides, nicht am Standardpaket. Keine Secrets im Client. Offline-Shell ist nicht gleich Offline-Cloud-Synchronisation.
Lokal: python3 -m http.server 8000, dann /beta/. Tests: node --test tests/*.test.mjs.
iOS: Safari → Teilen → Zum Home-Bildschirm → als Web-App öffnen.
Live-Ziel: https://topsoliino.github.io/mind-dungeon/beta/

## Entwicklung
Vor jeder UI-Arbeit [Styleguide](docs/STYLEGUIDE.md) lesen. [AGENTS.md](AGENTS.md) ist verbindlich.
Archiv: [Stand vor Lernapp](https://github.com/topsoliino/mind-dungeon/tree/archive/pre-learning-app-2026-12-08). Historische Spielmodule nicht in der neuen App laden. 
