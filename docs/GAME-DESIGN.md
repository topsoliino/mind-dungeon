# Memento – Strategie
Phase 01: klassisches Stratego-Regelwerk auf 10×10 (40 Figuren je Seite, zwei Seen), freie Aufstellung durch Tauschen, mobile Tap-Steuerung. Lokaler regelbasierter Gegner mit maskierter Beobachtung, keine Kenntnis unaufgedeckter Ränge. Verbesserte KI folgt in Phase 02.
Vor jedem eigenen Zug eine fällige Lernkarte; richtige Antwort: 3 Geistesblitze bis 8 Sekunden, 2 bis 20 Sekunden, danach 1; falsch 0. Kein Zeitlimit. Lernampel bleibt erhalten. Wenn keine Karte fällig ist, Zug ohne Bonus. Antwort und Belohnung werden bei Ampelwahl zusammen mit Partiezustand gespeichert. Partie liegt in progress.strategoBattle; alte guild-Daten und sonstiger Fortschritt bleiben erhalten.
Eine Fähigkeit pro Zug (vor regulärer Bewegung): Aufklärung 1 (Ranggruppe), Spionage 3 (Rang), Mobilisierung 2 (nach regulärem Zug zusätzlicher nicht angreifender Schritt), Täuschung 3 (benachbarte bewegliche eigene Figuren tauschen, Identitäten wieder verborgen), Rückzug 4 (für nächsten gegnerischen Angriff auf bewegliche Figur: optional orthogonales Ausweichen auf freies Feld, Gegner zieht auf ursprüngliches Ziel).
Vorläufige Balancingwerte. Kampagne und anspruchsvolle KI noch offen. Keine individuellen Rastergrafiken. Bestehende Fragenpakete, Konten, alte Gildendaten unverändert.

## Phase 02 – Gegner-KI
Neue Partien: geschützte Flagge in hinteren Reihen, Bombenring und mobile Front. Drei Stufen bei Aufstellung: Einfach (leichte Heuristik), Taktisch (Erwartungswerte und Gegenangriffsrisiken), Schwer (stärkere Risikobewertung, Flaggenschutz und weniger Zufall; Standard). Die KI erhält eine maskierte Beobachtung, nutzt öffentliche Verluste und Bewegungsausschlüsse sowie approximative Rangverteilungen; sie bewertet mögliche Angriffe, Gegenschläge, Geländewege, Mineure und Spione. Keine vollständige Baumsuche oder gelernte KI. Bestehende Partien behalten ihre Aufstellung; fehlende Verlusthistorie wird durch weiche Priorverteilung behandelt. Kein Datenbankumbau.

## Phase 04.5/04.6 – Painted War Table
Verbindliche Art Direction: docs/STYLEGUIDE.md; mobile UI, prozedurale Aquarelltexturen und illustrierte SVG-Einheiten. Regeln und Raster unverändert.

Gegnerzüge sind vor der nächsten Lernkarte sichtbar: animierte Bewegung, Herkunft/Ziel und bei Kampf beide öffentlich gewordenen Ränge mit Ergebnis. Der Spieler öffnet die nächste Karte per Tap; erst dann startet die Antwortzeit. Alte Spielstände ohne letzten Zug bleiben kompatibel.
