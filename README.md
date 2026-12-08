# Memento – Lernen zuerst
Mobile-first Lernapp für Psychologie, installierbar als Progressive Web App (PWA). Karteikarten sind die Kernmechanik, Gamification ist optional. Keine Rückkehr zu Stratego, Match-3 oder Ressourcenwirtschaft.

## Produkt und Roadmap
- Phase 1: Konto, bestehende JSON-Fragenpakete und Bilder, Themenwahl, Lernampel mit zeitbasierter Wiederholung, Markieren/Bearbeiten, markierte Karten, einfache Statistik, PWA.
- Phase 2: konfigurierbare Prüfungssimulation, offene Kurztexte mit Musterlösung, Kriterien und manuell bestätigten Teilpunkten; detaillierte Statistik. Semantische KI-Bewertung als spätere optionale Integration (API-Zugang fehlt). Keine Audioaufgaben.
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

## Phase 2 – Prüfungen und Textaufgaben
Prüfungen: mehrere Themen, Formate, Anzahl, optionales Zeitlimit; einmalige zufällige Auswahl, keine Lösungen vor Abgabe, überspringbare Fragen, Auswertung und Teilpunkte nach Abgabe. Prüfungsantworten werden erst nach bewerteter Abgabe einmalig in den Lernfortschritt übernommen; unbeantwortete Karten zählen als 0 Prüfungspunkte, verändern aber die Ampel nicht. Eine laufende Prüfung ist im aktuellen Tab flüchtig. Kurztext (`short-text`) enthält `modelAnswer` und `criteria` (Array aus `{label,keywords}`; Keywords optional und nur Suchhinweise). Eigene Kriterien werden manuell bestätigt, keine vorgetäuschte KI. Tagesstatistiken beginnen mit Phase 2; ältere Gesamtwerte bleiben erhalten. Keine neuen Cloud-Tabellen.

## Persönliches Profil
Im Konto sind Anzeigename (1–60 Zeichen), sechs lokale Avatare und ein eigenes Foto einstellbar. Fotos werden im Browser mittig quadratisch zugeschnitten, auf 192 × 192 px verkleinert und als begrenztes JPEG ohne Originalmetadaten im eigenen progress.profileAppearance gespeichert. Bei Avatarwahl wird das Foto aus diesem Feld entfernt. Keine neue Tabelle, kein öffentlicher Bild-Upload. Lernhistorie und Login-E-Mail bleiben unverändert.

## Freunde und Paketaustausch
Opt-in: Anzeigename und gewählter Standardavatar sind für angemeldete Mitglieder auffindbar, private Fotos und E-Mail bleiben privat. Freunde per vollständigem Freundescode hinzufügen; Nachrichten und Paketaustausch nur nach beidseitiger Freundschaft. Eigene importierte Pakete (nicht Standardpaket oder empfangene Kopien) können direkt angeboten oder mit Titel und Kartenanzahl für Freunde sichtbar gemacht werden. Anfragen enthalten keine Karten. Erst ein explizites Angebot übermittelt eine Kopie des Pakets; Empfänger importieren selbst, unter neuer stabiler Paket-ID. Keine Weitergabe des Lernfortschritts. Chat aktualisiert sich alle 5 Sekunden bei geöffnetem Chat, kein Push und keine Ende-zu-Ende-Verschlüsselung. Fragenduelle sind geplant, nicht implementiert. Die Datenbankmigration aktiviert RLS und rollenbeschränkte Zugriffe; die bisherigen Tabellen werden nicht verändert.
