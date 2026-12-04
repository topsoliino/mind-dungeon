# Memento

Reduktionistisches Steampunk-Singleplayer-Lernspiel. Beta 0.3: Hauptmenü, Cloud-Spielstand und Gildenwerkstatt.

Start: https://topsoliino.github.io/mind-dungeon/beta/ (nach Repository-Umbenennung: /memento/beta/). Lokal: python3 -m http.server 8000, dann /beta/.

- Bestehendes Supabase-Konto und accountgebundene Fragenpakete bleiben verwendbar.
- Genau ein Spielstand je Konto in public.memento_saves; Neuanlage überschreibt erst nach Bestätigung.
- Aktive Fragenpakete werden im Spielstand gespeichert; vor Neuanlage lokale Auswahl je Konto.
- Standardstapel KVT III (56 Karten) und JSON-Import; Einstellungen lokal.
- Werkstatt: verschiebbare Entitäten, Pan/Zoom, gerichtete Stränge, Test-Schränke und Kartenabfrage. Richtige Antwort +1 X und +4 Stabilität, falsche −8; Produktion folgt.
- Migration 20261203001148_memento_single_account_save ist bereits im bestehenden Supabase-Projekt angewendet. Alte Migrationen und Charakterdaten bleiben unberührt. Kein Reset der Datenbank.
- Tests: node --test tests/*.test.mjs

Design: docs/GAME-DESIGN.md. 

Die Werkstatt ist bildschirmfüllend; Karteikarten öffnen sich nur an der Urquelle. Korrekte Antworten lösen nach Schließen des Fensters einen visuellen Impuls aus. Testanschlüsse sind im kleinen Gildenmenü verborgen.

Beta 0.3: 4 × 8 Raster, adaptive Kamera, vertikaler Mobilfluss, Entitäten-Draft und deterministische Produktion je richtiger Antwort. Test-Schränke wurden durch funktionale Entitäten ersetzt. Siehe docs/GAME-DESIGN.md.

Beta 0.3.1: feste Rasterpositionen, seitliche/rückwärts gerichtete Stränge, mittige Kantenanschlüsse, X-Quelle garantiert im ersten Draft.

Beta 0.3.2: feste Rotation, manuelles orthogonales Routing, Neuverdrahtung, farbige Leitungskorridore.

Beta 0.3.3: endliche rangabhängige Entitätenurne, schrittweise Rasterfreischaltung, Z-Ressource ab Rang 5.

Beta 0.4.0: Partien pausieren/beenden, permanente Gilden- und Kampagnendaten, Level-/Artefaktübergang vorbereitet.

Beta 0.4.1: dreistufige Stabilitätsstrafe bei objektiv unmöglichen Entitätenziehungen (50/75/100 %).

Beta 0.4.2: verbindliche Ziehungen, absolute Stabilitätsverluste 50/75/100 Punkte.

Beta 0.4.3: neutrale Anschlussstellen, freie Zeichenrichtung und von Quellen abgeleitete Signalrichtung.

Beta 0.4.5: freigegebene Agrarquellen im Spiel und in der Entitätenziehung; gemeinsame Grafikpipeline mit dem Atelier.

Beta 0.4.6: inaktive Planungsstränge, reduzierte Quellanzeigen, Lernampel und Gildenbetrachtung bei Ziehungen.

Beta 0.4.7: robustes Touch-Snapping an allen Portkanten und direkte Nachbarverbindungen.

Beta 0.4.8: alle sieben Agrarquellen, neue eigenständige Ressourcen Rohholz/Feldstein/Humus.

Beta 0.4.9: Landwirtschaft & Ernährung mit sechs Rezeptentitäten und erweitertem Atelier.

Beta 0.4.10: stabile Radanimationen, Saatgutreiniger und Humusvorrat; Komposter mit freigegebener Humus-Optik.

Beta 0.4.11: Saatgutreiniger mit vollständig beweglicher Kurbel.

Beta 0.4.15: Aktive Ressourcen heißen Wasser, Ähren, Flachs, Lehm, Rohholz, Feldstein, Humus, Saatgut, Getreide, Stroh, Mehl und Brot. Acker und Komposter sind nicht mehr neu ziehbar. Alte Ressourcenbezeichnungen in früheren Versionsnotizen sind historisch; gespeicherte Bestände werden automatisch migriert.

Beta 0.5: automatische Nachbarschaftsstränge, feldbasierte Ziehung, Fokus, Übersicht, mobile Pergamentfläche und Auth-Verbesserungen.

Beta 0.5.1: feste Anschlusszahlen mit zufälligen Kanten, drei Startziehungen, Aktivierung −20 und richtige Antwort +10 Stabilitätspunkte.

Beta 0.6.0: Resilienzökonomie, jederzeit angrenzend bauen, drei Grundressourcen, Lager und Wassertransport.

Beta 0.6.1: 5×9-Raster, gerichtete Lagerentleerung, Rezeptkapazität und Ressourcensymbole.

Beta 0.6.2: mit Phase-09-Wasserkanälen zusammengeführt.
