# Visual Unification – Phase 03 · Master-Konzepttafel V1

Status: neuer Konzeptentwurf zur Nutzerabnahme. Keine Spielgrafik ersetzt. Kein Produktionsasset.

![Master-Konzepttafel](../assets/memento/agrar/concepts/master-concept-v1.webp)

## Konzept und Kalibrierung

- Gemeinsame Generierung der sechs Motive in einer 3×2-Tafel (1536 × 1024), oben Brunnen, Gehölz, Köhlerei; unten Doppelspiegel, Waldkaserne, Drachenhort. Der native Generator-Output wurde ohne Skalierung als hochwertiges WebP (Qualität 92) gespeichert. Eine Konzeptzelle umfasst ca. 512 × 512 px; Phase 04 benötigt separate native HD-Master.
- Stilziel aus [Visual DNA](VISUAL-DNA.md): sichtbare Aquarell- und Zeichentextur, organisch wuseliger Detailgrad, warme und kühle Naturfarben, ein gemeinsamer Blickwinkel und unregelmäßige Bodenränder. Die fünf ursprünglichen Referenzmotive wurden bei der Art Direction berücksichtigt; die tatsächliche Referenzbildübergabe an das Generierungswerkzeug ist nicht verifiziert.
- Tafel ist absichtlich auf Papier angelegt, nicht freigestellt. Die neue Atelier-Ansicht `atelier/concept/` vergleicht Original-Game-Renderer mit Ausschnitten und bietet zwei gemischte 3×3-Presets, Umschaltung Original/Konzept/gemischt, Labels, Raster und schematische Stränge. Die optische Papiereinblendung (multiply) ist ausdrücklich nur eine Montagehilfe.
- 3×3-Probe nutzt bestehenden `CAMERA_STEP` (150) und `boardArtLayout` für Originale, Kandidaten haben pro Motiv eine vorläufige Größe und einen Fußpunkt. Porttopologie und Überschneidungen sind nicht als spielbar verifiziert. Keine Änderungen an der tatsächlichen Spielgeometrie.

## Offene Einzelkorrekturen

- **Brunnen:** Wasseranimation, Bodenanker, gemeinsame Proportionen und Erkennbarkeit als Urquelle prüfen.
- **Gehölz:** Windrig und integrierte Sägevariante neu kalibrieren; Hauptbaum und Silhouette behalten.
- **Köhlerei:** Rauch und Glut bei Einzelmaster als getrennte Ebenen; Fundvariante mit Säge.
- **Doppelspiegel:** Zwei aktive Spiegelbecken müssen ohne Text eindeutig erkennbar sein; rückwärtiger Bogen darf keine dritte Funktionsfläche vortäuschen.
- **Waldkaserne:** Elfisch-magischen Charakter gegenüber Bergkaserne und Gefängniskaserne erhalten; kein Wechsel der Funktion.
- **Drachenhort:** Kohle/Glut statt neuer Schatzmechanik; lokales Atemrig und Helligkeit prüfen.

## Abnahmestatus

- Gemeinsamer Bildentwurf erstellt; keine Nutzerfreigabe vorweggenommen.
- Native Einzelauflösung, Alpha-Freistellung, exakte Bodenachsen, Werkzeuge, Animationsmasken, mobile Live-Darstellung und vollständige Browser-/Regressionstests noch offen.
- Phase 04: nur nach Stilabnahme einzelne Mastermotive in ≥1024 px nativer Motivbreite und getrennte Varianten erstellen.
