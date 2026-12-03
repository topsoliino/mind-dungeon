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
