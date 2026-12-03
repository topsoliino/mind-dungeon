# Memento – MVP-Konzept

## Bestätigte Regeln

- Singleplayer, reduktionistisches Steampunk-Setting.
- Gilde = gesamtes funktionales Produktionsnetzwerk; Entitäten = funktionale Elemente; Stränge = Verbindungen zwischen Entitäten.
- Start mit Urquelle und Ressource X. Die Urquelle ist unerschöpflich; jede Aktivierung erfordert eine richtige Karteikartenantwort.
- Normale Quellen enthalten endliche Vorräte, erschöpfen sich mit der Zeit und schließen sich.
- Falsche Antworten reduzieren, richtige Antworten erhöhen die Gildenstabilität.
- Spiegel vervielfachen Ressourcen in zwei, drei oder vier Richtungen.
- Waagen lösen bei Erreichen eines Ressourcen-Schwellenwerts einen Effekt aus.
- Schränke speichern Ressourcen für spätere Nutzung.
- Fabriken kombinieren unterschiedliche Ressourcen, um einen Effekt bzw. ein Produkt zu erzeugen.
- Neue Entitäten werden aus drei randomisierten Angeboten gewählt (eine von drei).
- Ziel: durch kluge Verbindung der Entitäten die Produktion maximieren und einen besonderen Gegenstand herstellen, der Story und zukünftige Gilden voranbringt.

## MVP

2D-Konstruktionsfläche, Urquelle, normale Quellen, Spiegel, Waagen, Schränke, Fabriken, gerichtete Stränge, Karteikartenintegration, Stabilität, Dreier-Draft, ein herstellbarer Zielgegenstand, lokales Speichern/Fortsetzen. Mechanik vor Grafik. Kein Multiplayer und keine Dungeon-Systeme.

## Noch offen / Designvorschläge

- Diskrete Simulationszeit statt Zeitdruck beim Erinnern; genauer Takt und Quellenverbrauch offen.
- Rückkopplungen ggf. mit Kapazitätsgrenzen, um triviale Endlosschleifen zu verhindern.
- Stabilitätswerte, Wiederherstellung und ehrliche Bewertung von Freitextantworten.
- Draft-Frequenz und kontrollierter Zufall zur Vermeidung unlösbarer Produktionsziele.
- Ressourcenrezepturen, erstes Artefakt, Story, Progression, UI und Audio.
- Technische Architektur: zunächst getrennte deterministische Simulation, Lernlogik, UI und Persistence; später Cloud-Integration ohne Überschreiben alter Lernpakete.

Die offenen Punkte sind keine verbindlichen Balancingvorgaben.

## Beta 0.1 – Hauptmenü
Ein Cloud-Spielstand pro Konto, frei benennbar, Überschreiben nach Bestätigung. Aktive Fragenpakete im Menü und in der Werkstatt änderbar. Account, Fortschritt, Einstellungen. Keine Produktionssimulation in diesem Schritt.

## Beta 0.2 – Werkstatt
SVG-Konstruktionsfläche mit Pan/Zoom, verschiebbaren Entitäten und gerichteten Strängen. Test-Schränke dienen nur zur Anschlussprüfung. Urquelle: +1 X und +4 Stabilität bei richtiger Antwort, −8 bei falscher, Grenzen 0–100; noch keine Konsequenz bei 0. Vorläufige Wiederholungslogik, Freitext normalisierter exakter Vergleich. X bleibt bis zur Produktionsphase an der Urquelle verfügbar. Cloud speichert Layout, Stränge, Antworten und Ressourcen im Spielstand. Werte und Testanschlüsse sind vorläufig.

## Beta 0.2.1 – Reduktion der Werkstatt
Die Gilde füllt den Bildschirm. Nur oben rechts bleibt ein Menüknopf; Fragenpakete und provisorische Testfunktionen sind dort verborgen. Klick auf die Urquelle öffnet eine einzelne Karte mittig. Nach korrekter Antwort: kurzes Feedback (450 ms), Ausblenden (180 ms), anschließend Urquellen-Impuls und sichtbare Weiterleitung entlang gerichteter Stränge. Falsche Antwort: Lösung für 2,6–6,5 s sichtbar, auch manuell schließbar; kein Impuls. Die Impulsweiterleitung ist vorerst eine reine Visualisierung, keine Ressourcenübertragung. Zyklen werden für diese Vorschau nur einmal besucht. Keine permanente HUD-Anzeige. 

## Beta 0.3 – Raster, Produktionskern und erster Draft
Kanonisches 4-Bahnen × 8-Stufen-Raster, auf Hochformat von unten nach oben, Querformat links nach rechts. Platzierung auf freien Feldern; Stränge durch Zwischenräume, vorwärtsgerichtet (Rückkopplungen später). Kamera passt sich belegten Feldern an, zeigt für Platzierung das gesamte Raster. Erste Entität nach erster richtiger Antwort, danach alle drei richtigen Antworten; deterministische, gespeicherte Draft-Credits und drei unterschiedliche Angebote. Vorläufige Typen: Schrank, 2/3/4-facher Spiegel, X-/Y-Quelle, Waage (3 X → Y). Ein richtiger Antwortzug = ein Produktionstakt; normale Quellen verlieren 1 Vorrat pro Takt (12 Startvorrat), kein Echtzeitdruck. Unverbundene Ressourcen werden gepuffert, Schränke vorerst ohne Kapazitätsgrenze; angeschlossene Schränke geben je Ressourcentyp höchstens 1 Einheit/Takt weiter. Spiegel vervielfachen auf verbundene Ausgänge; Waage wandelt X in Y. Datenbank speichert die komplette Transaktion vor der Animation; sichtbare Impulse basieren auf tatsächlichen Transfers. Falsche Antworten verändern nur Stabilität und Lernfortschritt. Alte Test-Schränke werden migriert, freie Positionen anhand der bisherigen Produktionsrichtung auf Raster abgebildet; nur inkompatible alte Stränge entfallen. Fabriken, Endziel, Rückkopplungen und endgültiges Balancing folgen.

## Beta 0.3.1 – Freie Strangrichtung und feste Entitäten
Felder sind nach Platzierung unveränderlich. Seitliche und rückwärts führende Stränge sind zulässig; geroutet über Zellkorridore. Mobile Anschlüsse: Doppelspiegel links/rechts, Tripelspiegel und Urquelle oben/links/rechts, Eingänge unten; Desktop rotiert mit dem Raster. Urquelle erzeugt weiterhin nur 1 X pro richtiger Antwort, bei mehreren verbundenen Ausgängen abwechselnde Verteilung. Erste Ziehung garantiert X-Quelle, Schrank, Doppelspiegel. Vierfachspiegel entfällt; Altbestand wird als Tripelspiegel migriert, vierter Ausgang entfällt. Ereignisbasierte Produktion: pro Entität maximal eine Aktivierung je Takt, Rücklauf bleibt bis zum nächsten Takt im Puffer. Kein Verschieben; Löschen weiterhin möglich.

## Beta 0.3.2 – Verdrahtung
Normale Quellen haben zwei gegenüberliegende Ausgänge, Urquelle bleibt Sonderfall mit drei. Draft-Entitäten erhalten fest deterministisch 0/90/180/270 Grad, Vorschau zeigt Ports. Urquelle startet unverändert bei 0 Grad. Stränge speichern eine Folge orthogonal benachbarter Rasterzellen; Start und Ende müssen die richtigen Portkanten benutzen, keine diagonalen Schritte. Ziehen folgt dem Pointer über Zellen, Rückwärtsziehen entfernt letzten Schritt. Tippen auf Ausgang und Eingang bietet automatische gültige Pfadsuche als Alternative. Neuzeichnen ersetzt belegte Ausgangs-/Eingangsverbindungen erst bei gültigem Abschluss. Pro Zelle eine Entität, beliebige Leitungen; freie Zellen mittig, belegte Zellen über seitliche Ringkorridore. Farben und kleine Versätze für gemeinsam genutzte Zellen. Alte Stränge werden bei gültigem Rasterweg migriert, andernfalls entfernt. Quellen liefern weiterhin 1 Ressource je Takt, abwechselnd an angeschlossene Ausgänge. Keine freie Drehung.

## Beta 0.3.3 – Ränge und endliche Urne
Rang ist die freigeschaltete Produktionsspalte (Desktop) bzw. Reihe (Hochformat), Start Rang 1. Platzierung in Rang 1 bis aktueller Rang+1, maximal 8; Platzierung im nächsten Rang schaltet ihn dauerhaft frei. Strangwege bleiben unabhängig vom Rang zulässig. Entitätstypen haben rarity (frühester Rang) und amount (Kopien pro Spielstand); aus der verfügbaren Urne werden bis zu drei verschiedene Typen gewichtet nach verbleibenden Kopien gezogen. Nur die gewählte Kopie wird verbraucht, die übrigen bleiben. Entfernen erstattet keine Kopie. Erste Ziehung garantiert X-Quelle sofern verfügbar. Vorläufige Stückzahlen: Rang 1 X-Quelle 2, Schrank 8, Doppelspiegel 7; Rang 2 Y-Quelle 4, Waage 4; Rang 3 Tripelspiegel 5; Rang 5 Z-Quelle 2. Z wird produziert, gespeichert und weitergeleitet, noch ohne eigenes Rezept. Alte Spielstände: Rang aus höchster belegter Spalte/Reihe, Verbrauch aus existierenden Entitäten rekonstruiert; historische bereits entfernte Entitäten sind nicht rekonstruierbar. Ränge und Verbrauch dauerhaft im Spielstand gespeichert. Keine zusätzliche permanente UI.

## Beta 0.4.0 – Partie und permanente Gilde
Eine Gilde pro Account mit dauerhaftem Namen und Lernfortschritt. Partiell laufender Zustand (`guild`): runNumber, runStatus active/paused/ended, runCorrect, Stabilität, Raster, Stränge, Ressourcen, Rang, Urnenverbrauch. Pause speichert die Partie und führt zum Hauptmenü; Fortfahren setzt sie fort. Manuelles Beenden mit Bestätigung und Stabilität 0 beenden die Partie dauerhaft; neue Partie setzt temporäre Werte zurück, erzeugt neuen Seed und startet bei Rang 1/100 Stabilität. `progress.campaign` hält Level, abgeschlossene Artefakte, permanente Erweiterungen, Mitarbeiter, Items, Stapeländerungen und Partiestatistik. Nur Datenstruktur, noch keine Erwerbsmechaniken. Lernfortschritt und aktive Pakete bleiben bestehen. Draft-Rhythmus zählt richtige Antworten pro Partie. Artefakt A → Level 2/Ziel B, ohne Rasterreset; konfigurierbare Beispieländerung: Waage aus Urne, Resonanzwaage (3 Y → Z) ab Rang 4 hinzu. Vorhandene Waagen bleiben. Permanente Deck-Overrides haben Vorrang. Artefaktübergang ist als atomarer Simulationsereignis-Hook implementiert; noch kein Herstellungsrezept/Factory-Trigger. B ist vorläufig letzter definierter Level. Keine Datenbankmigration nötig, bestehende JSON-Felder genügen.

## Beta 0.4.1 – Blockierte Entitätenziehung
Wenn eine verdiente Ziehung mangels freier erlaubter Rasterfelder oder verfügbarer Urnenexemplare nicht platziert werden kann, wird ihr Credit verbraucht und ein permanenter Zähler innerhalb der Partie erhöht. Verlust der aktuellen Stabilität: 50 %, 75 %, 100 %; dritter Fehlschlag beendet die Partie, ebenso ein früherer Verlust auf 0. Keine Strafe bei freiwilligem Aufschub, Abbrechen der Platzierung oder ungültigem Feldklick, solange eine gültige Platzierung existiert. Bereits verdiente blockierte Credits werden einzeln verarbeitet; Zähler bleibt bei Pause/Fortsetzen und nach erfolgreicher Platzierung erhalten, Reset nur beim neuen Run. Berechnung und Spielende werden atomar gespeichert. Grund 'placement' wird im Hauptmenü angezeigt. 

## Beta 0.4.2 – Verbindliche Ziehung und Stabilitätspunkte
Ersetzt die Prozentregel aus 0.4.1. Stabilität ist eine ganzzahlige Skala 0–100; die Fehlschläge kosten absolut 50, 75, 100 Punkte (Minimum 0). Ein freiwilliges Verwerfen einer Ziehung kostet dieselbe eskalierende Strafe wie eine unmögliche Platzierung; kein kostenloses Aufschieben. Rückkehr aus der Platzierung zur unveränderten Auswahl ist erlaubt, nicht zur normalen Werkstatt. Offene Ziehung blockiert weitere Antworten. Beim Verwerfen bleibt die Urne unverbraucht, aber Credit und Ziehungsindex werden fortgeschrieben. Bereits gespeicherte Bruchteile der Stabilität werden auf den nächsten ganzen Punkt gerundet; alte Strafzähler bleiben bestehen.

## Beta 0.4.3 – Neutrale Verbindungspunkte
Alle Anschlüsse sind beim Zeichnen gleichwertig: Start und Ende können beliebige vorhandene Ports sein; der gespeicherte Rasterweg ist unabhängig von der Ziehrichtung. Neue physische Stränge werden für die Produktion von den Quellen weg orientiert (geringere Graphdistanz zuerst, Gleichstand nach bisheriger Portrolle/ID); Altstränge behalten ihre gerichtete Semantik. Quellen empfangen keine Ressourcen, Quelle-zu-Quelle-Stränge sind physisch zulässig, transportieren aber nichts. Jede Entität behält ihre Produktionsfunktion; je Anschluss ein Strang. Neuverdrahtung erfolgt atomar. Neue neutrale Stränge haben keine statische Pfeilspitze; Impulse zeigen die tatsächliche Flussrichtung. Keine Änderung der Platzierungs- oder Stabilitätsregeln.

## Beta 0.4.4 – Agrarische Grundgestaltung und Entitäten-Atelier
Visueller Layer für Level I: warmes Pergament mit zurückhaltender botanischer Zeichnung, Platzierungsmarkierungen, Schatten, neutrale Messinganschlüsse und geroutete Wasserkanäle. Nur tatsächliche Transfers erzeugen Wasserimpulse; Richtung folgt dem bestehenden Produktionsplan, keine Änderung an Ressourcen X/Y/Z oder Spielregeln. Level II behält die bestehende Darstellung. Separates Atelier unter `atelier/` (ohne Anmeldung oder Speicherzugriff), mit geplanten Entitäten, Platzhaltern, Hintergrundwechsel, Zoom, Anschlüssen und allgemeinem Wasser-/Ankunftstest. Individuelle Illustrationen und Animationen folgen als eigene Assets; die Produktionsrezepte bleiben Entwürfe. Die SVG-Grundgrafiken sind nach der freigegebenen Referenz neu umgesetzt, nicht aus der Konzepttafel ausgeschnitten.

## Beta 0.4.5 – Freigegebene Agrarquellen im Spiel
Level I verwendet die freigegebenen transparenten WebP-Miniaturen für Urquelle (Urbrunnen), X-Quelle (Wildgetreide), Y-Quelle (Flachswiese), Z-Quelle (Lehmgrube). Gildenfläche und Draft verwenden dieselben Grafiken; Atelier und Spiel teilen den Darstellungs- und Animationcode. Tatsächliche Produktionsereignisse steuern Quelleneffekte, ohne zusätzliche Takte oder Ressourcen; ausgehende Wasserimpulse folgen den bestehenden Strängen. Erschöpfte Quellen bleiben sichtbar und gedämpft, ohne Wachstumsanimation. Anschlusspunkte, Rotationen, Auswahl, Routing, Lernlogik, Spielstandschema und Level II bleiben unverändert. Titelgrafik im Gildenmenü (keine zusätzliche permanente HUD). Zuordnungen X/Y/Z sind weiterhin visuell, keine neuen Rezepturen.

### Grafikpolitur 02 – Partikel
Quelleneffekte mit dichter verteilten Wassertröpfchen, Spreu, Blütenpartikeln sowie Lehmstaub und weichen Staubwolken. Deterministische Bewegungsbahnen, reduzierte Partikelzahl bei reduzierter Bewegung. Gemeinsamer Renderer im Atelier und Level I; Produktionsablauf, Dauer und Grafikdateien unverändert.

## Beta 0.4.6 – Planung und Lernampel
Stränge können ohne Verbindung zur Urquelle gespeichert werden. Nur die physisch mit der Urquelle verbundene Komponente produziert oder transportiert Ressourcen; normale Quellen außerhalb bleiben unverändert. Quelle zeigt verbleibende Ressourcen inklusive bereits gepufferter eigener Ressource, keine Aktivierungszahl; Urquelle ohne Beschriftung. Nach Antwortprüfung verbindliche Lernampel: Rot nach 5 weiteren beantworteten Fragen, Gelb nach 15, Grün aus dem aktiven Lernpool. Fälligkeit und Bewertung werden atomar mit der Antwort gespeichert; bei fehlenden fälligen Fragen keine vorzeitige Wiederholung. Vorhandene alte Lernhistorie ohne Ampel bleibt nutzbar. Draft kann zur rein visuellen Betrachtung ausgeblendet werden, bei unveränderter Auswahl; währenddessen nur Kamera, kein Spielen oder Umverdrahten. Kein kostenloser Aufschub.

## Beta 0.4.7 – Touch-Snapping
Start und Ende von Strängen werden anhand der geometrischen Portpositionen mit einem zoomabhängigen Fangradius (bis 24 CSS-Pixel, im Raster begrenzt) erkannt, unabhängig von SVG-Elementtreffern. Direkt benachbarte, gegenüberliegende Ports rasten auch bei unvollständiger Touch-Spur ein. Längere manuelle Pfade bleiben an die tatsächlichen Rasterzellen und korrekten Anschlusskanten gebunden. Quellen können weiterhin physisch miteinander verbunden werden.

### Atelier 03a – Acker
Atelier-only: freigestellte, transparente WebP-Zustände Aussaat/Bewässerung/Ähren aus der freigegebenen Konzepttafel. 3,2-s-Vorschau mit weichen Überblendungen, Wasser-, Wachstums- und Erntepartikeln; reduzierte Bewegung wechselt statische Zustände. Drei vorgeschlagene Eingänge (Wasser, Humus, Saatgut) und ein Ausgang (Ähren) sind reine Vorschau. Kein neuer Spieltyp, keine Produktionsrezeptur und keine Änderung am Spielstand.

### Atelier 02 – Drei weitere natürliche Quellen
Gehölz (Rohholz), Steinvorkommen (Feldstein), Humuslager (Humus) als freigestellte WebP-Illustrationen ohne schwebende Partikel und eingezeichnete Wasserläufe. Separate deterministische SVG-Effekte: 24 grüne/goldgrüne Blätter, 22 Gesteinssplitter/Staubpartikel bzw. 26 trockene Blätter/Erdpartikel, bei Stein und Humus zusätzlich dezente Staubwolken. Aktivierungsphase 1,1 s, danach Wasserimpuls und Ausklang (2 s insgesamt); reduzierte Bewegung mit statischem, sparsamerem Effekt. Atelier-only: noch keine Spieltypen, keine Umbelegung von X/Y/Z und keine Änderung der Ressourcen- oder Produktionslogik. Acker 03a bleibt im Atelier erhalten.

### Atelier 02 – Bodenkacheln
Gehölz, Steinvorkommen und Humuslager erhalten eine gemeinsame isometrische Bodenkachel (SVG) mit Holz-/Messingrahmen und türkisfarbenem Anschlussstein. Der vorhandene Motivsprite sitzt verkleinert auf der statischen Kachel; Partikel bleiben eigenständige animierte Ebenen. Die vier vorhandenen Quellensprites mit bereits integrierter Kachel bleiben unverändert. Keine Änderung der Produktionsregeln oder des Spiels.

## Beta 0.4.8 – Vollständige Quellenkollektion
Gehölz, Steinvorkommen und Humuslager sind eigene Spieltypen mit Ressourcen Rohholz, Feldstein und Humus. Endliche Quellen produzieren wie bisher eine Einheit je korrekter Antwort, nur in der physischen Komponente der Urquelle, maximal 12 Einheiten. Je zwei entgegengesetzte Anschlüsse, reguläre Drehungen. Vorläufige Urne: Gehölz Rang 2, 2 Kopien; Steinvorkommen Rang 3, 2 Kopien; Humuslager Rang 2, 3 Kopien. Level II keine neuen Ziehungen dieser drei Quellen; bereits platzierte Exemplare bleiben erhalten und funktionsfähig. Lagerung, Transfers und Spiegel unterstützen alle sechs Ressourcen; X/Y/Z und alte Rezepte bleiben unverändert. Bestehende Spielstände werden beim Laden ohne Reset normalisiert. Acker und weitere Produktionsentitäten bleiben Atelier-Entwürfe. Kein neues Herstellungsrezept.

## Beta 0.4.9 – Phase 03: Landwirtschaft und Ernährung
Sechs funktionale Produktionsentitäten: Acker (1 X/Wasser + 1 Humus + 1 Saatgut → 2 Ähren; einmalig 2 Saatgut beim Platzieren), Dreschwerk (1 Ähren → 1 Getreide + 1 Stroh), Saatgutsortierer (1 Getreide → 1 Saatgut), Kornmühle (1 Getreide → 1 Mehl), Backofen (1 Mehl + 1 X/Wasser + 1 Rohholz → 1 Brot), Komposter (1 Stroh + 1 X/Wasser → 1 Humus). Alle Zahlen und Draft-Ränge/Kopien vorläufig. Keine Umdeutung/Migration der bisherigen X/Y/Z-Bestände; X dient vorläufig als Wasser-Token, Rohholz als Brennstoff. Jede Entität fertigt höchstens einmal pro korrekter Antwort, atomarer Zutatenverbrauch; Outputs werden auf den zugeordneten Ausgangsport gepuffert/weitergeleitet. Rezeptports (je eine Rasterkante) orientieren neutrale physische Stränge für Produktion; unverbundene oder falsch gerichtete Stränge transportieren nicht, die physische Verbindung bleibt möglich. Level II keine neuen Phase-03-Ziehungen, vorhandene Entitäten bleiben. Gemeinsame WebP-Illustrationen und separate Aktivierungseffekte im Spiel und Atelier; tatsächliche Craft-Ereignisse steuern Animationen. Atelier: Vergleich, Phasenbuttons, Scrubber, Stränge/Partikel/Ports umschaltbar, Rezeptinformationen, unveränderter unabhängiger Testmodus. Acker behält sein vorhandenes 3-Zustände-Sheet. Die fünf weiteren Motive sind zur visuellen Abnahme. Keine Spielstands- oder Datenbankrücksetzung. Granarium und weitere Phasen noch nicht implementiert.
