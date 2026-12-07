# Visual Unification – Phase 04 · Selektives Redesign (Arbeitsstand)

Die Master-Konzepttafel V1 wurde stilistisch bestätigt. Dieser Schritt erstellt individuelle Kandidaten; er ist keine Spielintegration und nicht als abgeschlossene Phase zu werten.

## Erster Einzelmaster

![Brunnen V1](../assets/memento/agrar/redesign/urquelle-v1.webp)

- Brunnen: 1254 × 1254 px, native Generierung ohne Hochskalierung, Alpha-Kanal, hochwertige WebP-Konvertierung. Gewachsener Boden ohne Rahmen, Weinlaub, Steinbrunnen, Seilwinde, Eimer, Laterne, Wasserüberlauf und kleine Pflanzen.
- Mehrere generierte Varianten des Brunnens wurden gesichtet. V1 folgt der Master-Konzepttafel und wurde aufgrund der klaren Brunnensilhouette ausgewählt. Die tatsächliche Übergabe aller fünf Referenzbilder an die Bildgenerierung bleibt nicht verifiziert.
- Noch offen: Rand-/Alpha-Prüfung in Browseransichten, genaue Bodenachsen, 3×3-Integration, lokale Wasseranimation; keine automatisierte Stilfreigabe.

## Produktionsstatus

| Gruppe | Zielzahl | Neue Einzelmaster |
|---|---:|---:|
| Grundlegende Redesigns | 7 | 1 |
| Gezielte Korrekturen | 12 | 0 |
| Neue Umgebungen | 2 | 0 |
| Erhaltene Referenzen | 5 | nicht erforderlich |

Doppelspiegel, Tripelspiegel, Hauptstraße, Tempel, Altar und Drachenhort sind noch offen. Sammeltafeln und redundante Varianten werden nicht als fertige Einzelmaster gezählt. Die weiteren generierten Sammeltafeln wurden verworfen, da sie nicht den Einzelasset-Anforderungen entsprachen.

## Arbeitsoberfläche

`atelier/redesign/` führt alle aktiven Audit-Entitäten mit dem aktuellen Spielrenderer, Auftrag aus Phase 01 und nur tatsächlich vorhandenen neuen Kandidaten. Filter, Hintergrundwechsel, Spielfeld-/Detailmaßstab, Bodenanker, Originalauflösung und lokale kandidatenspezifische Stilbewertung. Die Kandidatenliste ist vom produktiven Renderer getrennt und verwendet einen eigenen LocalStorage-Schlüssel. Stilfreigabe im Atelier ersetzt nicht die technische Abnahme und setzt keine Spielgrafik automatisch.

Neue Kandidaten erhalten versionierte Pfade in `assets/memento/agrar/redesign/` und Metadaten in `src/redesign-model.mjs`. Bestehende Spielgrafiken, Regeln, Werkzeuge und Spielstände bleiben unverändert. Siehe [Visual DNA](VISUAL-DNA.md), [Master-Konzepttafel](MASTER-CONCEPT.md).
