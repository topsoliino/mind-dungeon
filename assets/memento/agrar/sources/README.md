# Quellen – visuelle Abnahme 02

Vier freigestellte Miniaturen aus der im Chat freigegebenen Konzepttafel (WebP, Alpha-Maske). Vorläufiger Atelier-Stand, keine Gameplay-Integration. Die Zuordnung X/Y/Z ist rein visuell. Animationslayer in src/atelier-sources.mjs. Gehölz, Steinvorkommen und Humuslager bleiben geplant.

Ab 0.4.5 für Level I freigegeben. Gemeinsame Darstellung in src/source-art.mjs, Atelier und Spiel verwenden dieselben WebP-Dateien. Die drei übrigen natürlichen Quellen bleiben geplant.

## Ergänzung 02
Gehölz, Steinvorkommen und Humuslager (WebP, Alpha-Masken) sind zur visuellen Abnahme im Atelier. Lose Partikel, Rauch und Wasserläufe wurden aus den Konzeptmotiven ausgespart. Die dynamischen SVG-Effekte werden separat erzeugt. Die drei Motive haben noch keine Gameplay-Zuordnung.

Die drei zusätzlichen Quellen nutzen die gemeinsame statische `bodenkachel.svg` unter den transparenten Motivsprites. Partikel bleiben unverändert separate Effekte.

Ab 0.4.8 alle sieben Quellen für Level I freigegeben; neue Ressourcen Rohholz, Feldstein und Humus. Die gemeinsame Kachel bleibt erhalten.

0.4.12: `lehmgrube-classic.webp` (230 × 195), `gehoelz-classic.webp` (260 × 254), `steinvorkommen-classic.webp` (260 × 173). Transparente Motive mit vollständig integrierten Kacheln; kein zusätzlicher Sockel. Originale Dateien bleiben erhalten.

0.4.13: freigegebene `*-refined.webp` (Gehölz 300 × 315, Steinvorkommen 300 × 236, Lehmgrube 300 × 213, Humusvorrat 300 × 223). Alpha-Freistellung mit bereinigten Randpixeln; alle Kacheln integriert. Komposter verwendet das neue Humusmotiv mit derselben Breite.

Atelier 060: `gehoelz-mixed060.webp` (320×348, Alpha), `gehoelz-mixed060-wind.png` (336×364, RGB; 8px Rand). Windkarte neutral in unteren Bereichen, lokale Kronenbewegung über SVG-Displacement. Kein Hintergrundwald, kein statischer Partikelstrom. Nur Atelier.

0.4.17: `gehoelz-compact061.webp` (320×355, Alpha), `gehoelz-compact061-wind.png` (336×371, RGB), gemeinsame freigegebene Waldgrafik in Spiel und Atelier; 86% Darstellungsbreite.
