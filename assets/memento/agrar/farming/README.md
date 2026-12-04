# Acker 03a
Transparentes WebP-Spritesheet (3 × 276 × 210 px, horizontal). Freigestellte Illustrationen aus der freigegebenen Konzepttafel. Ausschließlich Atelier-Vorschau; Gameplay noch nicht angebunden.

## Phase 03 – 0.4.9
Acker-Spritesheet sowie fünf freigestellte WebP-Illustrationen. Bodenkacheln sind Bestandteil der Motivgrafiken, bewegte Partikel sind ausschließlich SVG-Overlays. Die Illustrationen der fünf weiteren Produktionsentitäten sind zur visuellen Abnahme; im Spiel verwendbar. Gemeinsamer Renderer src/farm-art.mjs.

0.4.10: Komposter rendert die freigegebene Humus-Illustration aus sources/ mit Bodenkachel. Alte WebP-Datei bleibt archiviert. Radinnenflächen werden separat in src/wheel-art.mjs gezeichnet.

0.4.14: vier `*-aquarell.webp` (300 px breit, Alpha, integrierte Kachel), alte Sprites archiviert. Acker-Sheet nur noch zur Darstellung bestehender Spielstände. Radmasken in wheel-art.mjs neu kalibriert.

0.4.16: vier `*-character.webp` (320px breit, Alpha, integrierte Kachel). Maße: Dreschwerk 320×259, Saatgutreiniger 320×258, Kornmühle 320×286, Backofen 320×281. Rad- und Arbeitskoordinaten neu kalibriert. Alte Motive als Archiv.

Atelier 057: `dreschwerk-workplace.webp` (320×259), `dreschwerk-rig.webp` (470×119), `saatgutsortierer-rig.webp` (405×73), `kornmuehle-rig.webp` (365×113). Je Rig fünf horizontale Zellen: statische Reparatur, texturierter Rotor, Vordergrund, Kurbelarm, Griff. Native Ausschnittskoordinaten in farm-motion.mjs. Nur Atelier bis zur Abnahme.

Atelier 058: `dreschwerk-classic058.webp` (320×320) und `dreschwerk-classic058-rig.webp` (375×90; fünf Zellen à 75×90), neue gedämpfte Aquarellsilhouette. Nur Atelier.

Atelier 059: `dreschwerk-classic059.webp` (320×320) und `dreschwerk-classic059-rig.webp` (375×90), farbigere freigegebene Vorlage ohne statischen Kornstrom, neuer Texturatlas. Nur Atelier.
