# Memento Visual Identity v1 — Painted War Table
Verbindliche Art Direction (Phase 04.5/04.6). Mobile zuerst, klassische Brettspielgeometrie unverändert.

## Leitbild
Handgemalte, aquarellierte historische Militär-Fantasy; ruhig heroisch, poetisch, hochwertig. Papier, Pigmente, Tinte, Holz und Messing. Keine fotorealistischen Charakterbilder, Neonfarben, glänzenden Kunststoff- oder Sci-Fi-Oberflächen. Malerische Materialität, klare Informationen.

## Palette / Tokens
Quelle der Wahrheit: src/design-tokens.css.
Pergament #E9DEC7, warmes Pergament #D8C8A8, Elfenbein #F5F0E4, Walnuss #5B4636, Kohle #2E2A28, Tintenblau #314A5E, Bannerblau #4B6D8A, Feldrot #8E3B35, Karmin #6D2727, Messing #B9914C, Lichtgold #D9B35F, Oliv #66715B, Wasser #54788C. Eigene Fraktion blau, Gegner rot; zusätzlich Rangzahl, Silhouette und Fragezeichen zur Information. Helles Papier ist Standard für neue Einstellungen; dunkle Tintenvariante bleibt wählbar.

## Typography
Georgia / Times als klassische Display-Serif, native Systemschrift für Lesetext, Buttons und Rangzahlen. Rangzahlen fett und tabellarisch auf kontrastreichem Elfenbeinplättchen. Keine externen Fonts.

## Board und Tiles
10×10, bestehende Seen, 2px Fugen und quadratische Zellen bleiben erhalten. Pergamentfarbene, alternierende Pigmentfelder, weiche Texturvariationen; Seen mit blauem Wash und handgezeichneten Wellen. Auswahl mit Goldrahmen; freier legaler Zug mit Punkt, Angriffsziel mit Rand statt verdeckender Markierung. Terrain bleibt klar unterscheidbar.

## Units
Einheitliche 32×32 SVG-Ink-and-Wash-Miniaturen in src/strategy/art.mjs: reduzierte historische Offiziersbüsten, unterschiedliche Kopfbedeckungen, Spion, Aufklärer, Mineur, Bombe und Standarte. Fraktionsplakette mit gemeinsamem Papier/Wash; klare Rangzahl bei beweglichen sichtbaren Einheiten. Unbekannte Gegner zeigen ausschließlich ein Fragezeichen-Wappen, Aufklärung nur L/M/H/•. Keine verdeckten Ränge an den Zeichenrenderer übergeben. Aufgedeckt: Goldkontur; eigene aufgedeckte Figuren gestrichelt.
Illustrationen sind bewusst stilisierte Vektoren mit gemeinsamen Pigmenttexturen, keine individuell generierten Aquarellgemälde.

## UI / Icons
Pergamentpanels, dezente dunkle Rahmen, Primäraktionen in Tintenblau bzw. Messing bei Dunkelmodus. Karteikarten wie Wissensblatt; klare Antwortoptionen mit Auswahlrahmen, Ampel zusätzlich mit farbiger Kante. Kompakte Kommando-Buttons mit einheitlichen 32×32 Icons. Geistesblitz als goldener Funke. Keine Änderung der Spiellogik oder Belohnungen.

## Motion & Mobile
Kurze Tastendruck-Reaktion (150ms), keine dauerhaften Animationen. Reduzierte Bewegung respektiert Geräteeinstellung und Spieloption. Gegnerzüge gleiten über das Spielfeld (320–800 ms); Herkunft und Ziel werden gestrichelt bzw. durchgezogen markiert. Kampfresultat bleibt vor der nächsten Lernkarte lesbar. Bei reduzierter Bewegung bleiben Markierungen und Ergebnis sichtbar, ohne Gleiten. Beide Seiten heben ihre Figuren beim Ziehen kurz an. Bei Angriffen bündelt eine Vignette den Blick auf das Ziel. Die Figuren zeigen ihre öffentlichen Kampfränge, halten beim Treffer kurz inne und weichen entsprechend dem Ergebnis zurück. Beim Entschärfen erlischt der Funke der Bombe. Aufklärung zeigt einen Pigmentring mit Ranggruppe, Spionage deckt den genauen Rang durch eine Drehung auf. Reduzierte Bewegung überspringt diese Effekte. Ein leiser Holzklang lässt sich in den Einstellungen aktivieren. Safe Areas, volle Brettbreite im Hochformat, keine horizontale Scrollfläche. UI-Buttons mindestens 44px, Brettzellen sind wegen 10×10 die bewusste Ausnahme.

## Produktionsregeln
Verwende Tokens statt lokaler Farbvarianten. Neue SVG-Assets: klare Silhouette, wenige Konturen, matte Pigmente, gleiche 32×32-Grammatik, auf 28–36px prüfen; keine Fotorealistik, keine individuellen Rastergrafiken ohne Entscheidung. Gemeinsame SVG-Texturen unter assets/painted/ sind prozedural und wiederverwendbar. Neue Art darf keine verborgenen Informationen preisgeben. Vor Änderungen dieser Datei und AGENTS.md beachten.

Figureninfo und Rundenauswertung als kompakte Papierstreifen am Brettrand; eigene und gegnerische Ergebnisse getrennt, keine zusätzliche Bestätigung zwischen den beiden Ereignissen. Mission nutzt dieselben Tiles und Marker.
