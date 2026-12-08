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

## Phase 3 – Motivation
Tagesziel: 10, 20, 30 oder 50 verschiedene Karten pro Tag (Standard 20). XP: einmal je Karte und Tag, 10 XP richtig, 5 XP falsch; Wiederholung am selben Tag bringt keine weiteren XP. Ein Lernstreak zählt aufeinanderfolgende Tage mit mindestens einer gespeicherten Antwort; heute noch offen hält die Serie bis Tagesende. Tageswechsel und Wochenliga nutzen Europe/Berlin; Montag beginnt eine neue Woche. Die Liga zählt alle gespeicherten Antworten der Woche einschließlich Wiederholungen und Prüfungsantworten, unabhängig von Korrektheit. Grundlage sind die täglichen Antwortzähler, auch aus Phase 2, soweit vorhanden. Freunde-Profil und ausdrückliche Teilnahme erforderlich. Name und Avatar werden automatisch aus dem Lernprofil synchronisiert; eigenes Profilfoto nur nach einmaliger, widerrufbarer Liga-Freigabe, danach automatisch aktualisiert. Andere Lerndaten bleiben privat. Der Datenbanktrigger leitet den Wert aus dem gespeicherten Lernprofil ab; da Karten und Bewertungen clientseitig sind, ist die Rangliste nicht manipulationssicher. Keine Belohnungen mit Geldwert. XP und eindeutige Kartenzählung starten ab Phase 3, Streaks ebenfalls; keine erfundenen historischen Daten. Pawlow reagiert visuell auf Antworten und Sitzungsabschluss. Animationen beachten reduzierte Bewegung. Keine Pflicht zur Teilnahme, keine Strafe oder Sperre bei verfehltem Ziel. Fragenduelle und Abenteuer sind nicht Bestandteil von Phase 3.

## Mobile Bedienung und Updates
Single Choice zeigt reine Antwortbuttons ohne Kreise oder Kästchen und wird im Lernmodus direkt durch Antippen ausgewertet; Multiple Choice hat Checkboxen und einen festen Bestätigungsbutton. Keine zusätzlichen Fragetyp-Hinweise. Prüfungsmodus speichert die Auswahl ohne sofortige Auswertung. Die Lernampel bleibt nach Feedback unten erreichbar. Lange Texte und Abbildungen bleiben scrollbar; Fragenbilder lassen sich vergrößern. Prüfungen behalten freie Navigation ohne sofortige Auswertung. Liga ist zusätzlich über Lernen erreichbar. Konto bietet manuelle App-Aktualisierung; neue Service-Worker-Versionen melden sich nach Aktivierung, ohne eine Lernsession automatisch neu zu laden.

## Phase 4 – Abenteuer
Freiwilliger Einstieg unter Lernen → Abenteuer, ohne zusätzlichen Haupttab. Jedes vorhandene Fragenpaket erzeugt einen Pfad in der Reihenfolge seiner Kategorien und Unterthemen: Checkpoints mit bis zu sechs Karten, mindestens 60 % richtig (aufgerundet), danach ein Kapitelboss. Ein Boss hat bis zu fünf LP, der Spieler drei LP. Richtig = ein Boss-LP weniger, falsch = ein Spieler-LP weniger. Kleine Pakete passen das Ziel an. Bosskarten werden zufällig ohne Wiederholung gewählt. Der nächste Abschnitt wird nach einem Erfolg freigeschaltet, abgeschlossene Abschnitte bleiben wiederholbar. Keine Zeitlimits, keine Strafkosten, keine Veränderung der normalen Lernampel. Jeder bewertete Antwortversuch wird zusammen mit dem Abenteuerzustand atomar im bestehenden progress-Feld gespeichert; Pause/Fortsetzen auch nach App-Neustart und auf anderen Geräten. Nur der noch nicht bewertete Entwurf ist flüchtig. Bei geänderten oder fehlenden Paketkarten lässt sich der Versuch beenden; gespeicherte Lernantworten bleiben erhalten. Eigene Vektor-Bossillustrationen, keine alten Spielmodule, keine neue Datenbankmigration. Fragenduelle weiterhin geplant.
