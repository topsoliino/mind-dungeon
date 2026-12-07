# Visual Unification – Phase 01: Audit

Atelier → Visual Audit (`atelier/audit/`). Rein visuelle, lokale Arbeitsoberfläche; keine Authentifizierung, keine Spielstandsoperationen. Die Standardurne von Level I wird aus `urnState` abgeleitet (alle Ränge), dazu Brunnen, Fischgrund als Opferbelohnung und Kriegsfeld als Sonderentität. Historische Spielstände können weitere Alt-Typen enthalten; diese werden bewusst nicht als aktive Entwürfe dargestellt.

Galerie: produktive Game-Renderer einschließlich HD-Varianten und `boardArtLayout`, geschlossener Gate-Ruhezustand, ohne Werkzeuge, Wasser, Beschriftungen im Bild oder Ressourcenzähler. Das Kriegsfeld ist ein exemplarischer Zustand mit einem Kampfzwerg, nicht eine neue Illustration. Fehlende individuelle Illustrationen werden markiert, nicht durch Atelier-Entwürfe ersetzt. Gleichbreitenmodus ist eine separate Diagnostik, kein Spielmaßstab.

Acht Bewertungsdimensionen: Zeichenstil, Farbwelt, Perspektive, Boden/Übergänge, Licht/Schatten, Proportionen, Detailgrad, Animationen. 1 = deutlicher Stilbruch, 2 = Korrekturbedarf, 3 = weitgehend passend, 4 = sehr stimmig. Keine automatische Bewertung; erst Referenzmotive festlegen. Pro Entität eine lokale Bewertung und Notiz, Referenzkandidaten/Beibehalten/Korrigieren/Neu illustrieren. Export als JSON (lokale Daten, nicht Spielstand). Der Browser speichert ausschließlich Audit-Notizen unter eigenem Schlüssel.

Phase 02 erst nach Sichtprüfung: 3–5 Referenzmotive bestimmen; anschließend Style Bible. Keine Illustrationen oder Gameplay-Regeln werden in Phase 01 geändert.

## Statische Erstbewertung · wuseliger Aquarell-Look

Stilziel: sichtbare Aquarelllasuren, organische asymmetrische Silhouetten, handwerkliche Mikrogeschichten, botanische Vielfalt, warme und kühle Farbakzente, klare Hauptmotive. Keine einheitliche Sepiatönung oder pauschale Detailreduktion. Rahmen perspektivisch vereinheitlichen und langfristig in die Welt integrieren. Die 24 aktiven Einzelillustrationen wurden direkt als WebP angesehen. Bewegte Renderer und Bildschirmwirkung wurden nicht praktisch getestet; Animation bleibt unbewertet. Zwei Sonderentitäten ohne eigene Illustration erhalten keine statischen Punktwerte. Referenzen sind Kandidaten, keine Freigaben. Daten in `src/visual-audit-initial.mjs`; persönliche lokale Bewertungen werden nicht überschrieben.

| Entität | Stil | Farbe | Perspektive | Boden | Licht | Proportion | Detail | Ø (7 Kriterien) | Vorschlag |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Brunnen | 2 | 3 | 3 | 2 | 3 | 2 | 2 | 2.4 | redesign |
| Gehölz | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 3.9 | reference |
| Steinvorkommen | 3 | 2 | 4 | 2 | 3 | 3 | 2 | 2.7 | adjust |
| Kristallvorkommen | 2 | 3 | 4 | 2 | 2 | 3 | 3 | 2.7 | adjust |
| Lehmgrube | 3 | 3 | 4 | 2 | 3 | 3 | 3 | 3.0 | adjust |
| Lager | 2 | 3 | 3 | 2 | 2 | 2 | 4 | 2.6 | adjust |
| Doppelspiegel | 2 | 2 | 4 | 1 | 2 | 2 | 2 | 2.1 | redesign |
| Tripelspiegel | 2 | 2 | 4 | 1 | 2 | 2 | 2 | 2.1 | redesign |
| Köhlerei | 3 | 3 | 4 | 2 | 3 | 4 | 4 | 3.3 | reference |
| Kupfermine | 2 | 3 | 4 | 1 | 2 | 4 | 4 | 2.9 | adjust |
| Hauptstraße | 2 | 3 | 4 | 1 | 2 | 3 | 2 | 2.4 | redesign |
| Tempel | 2 | 2 | 4 | 1 | 2 | 3 | 3 | 2.4 | redesign |
| Altar | 2 | 2 | 4 | 1 | 2 | 3 | 3 | 2.4 | redesign |
| Drachenhort | 1 | 2 | 3 | 1 | 1 | 3 | 3 | 2.0 | redesign |
| Lichtung | 4 | 4 | 4 | 2 | 4 | 4 | 4 | 3.7 | adjust |
| Naturwunder | 4 | 3 | 4 | 3 | 4 | 3 | 4 | 3.6 | reference |
| Fallgitter | 3 | 2 | 4 | 2 | 3 | 4 | 3 | 3.0 | adjust |
| Dorffest | 3 | 2 | 4 | 2 | 2 | 4 | 4 | 3.0 | adjust |
| Ruine | 3 | 2 | 4 | 3 | 3 | 4 | 3 | 3.1 | adjust |
| Schamanin | 4 | 3 | 4 | 3 | 4 | 4 | 4 | 3.7 | reference |
| Wegelagerer | 4 | 2 | 4 | 3 | 3 | 4 | 4 | 3.4 | adjust |
| Bergkaserne | 3 | 3 | 4 | 4 | 3 | 4 | 3 | 3.4 | adjust |
| Waldkaserne | 4 | 3 | 4 | 4 | 3 | 4 | 4 | 3.7 | reference |
| Gefängniskaserne | 4 | 2 | 4 | 4 | 3 | 4 | 4 | 3.6 | adjust |
| Fischgrund | – | – | – | – | – | – | – | – | redesign |
| Kriegsfeld | – | – | – | – | – | – | – | – | redesign |

- **Brunnen:** Kleine 215-px-Illustration, steife Symmetrie, Banner und dominante Messingfassung. Als Herzstück größer denken: unregelmäßiger Steinbrunnen, Moose, Efeu, Wasserüberlauf und kleine Funddetails; Silhouette klar halten.
- **Gehölz:** Verzweigte alte Eiche, Birke, Nadelbaum, Wurzeln, Pilze und Farn ergeben natürliche Tiefenstaffelung. Referenz für Wuchs, Blattgruppen und Wuselgrad; Rahmen reduzieren und HD-Master neu aufbauen.
- **Steinvorkommen:** Kantige Felsgruppen gut lesbar, aber sehr grau-beige und karg. Mehr unterschiedlich große Steine, Moos, kleine Pflanzen und lockere Pinselspuren; kein Berg aus beliebigen Requisiten.
- **Kristallvorkommen:** Boot und Seeufer sind eine starke kleine Geschichte. Kristalle zu riesig und glatt, Wasser zu geometrisch glänzend, goldener Sockel zu dominant. Aquarelligere Wasserreflexe, unregelmäßige Ufer und reduzierte Glanzlichter.
- **Lehmgrube:** Grube, Seilzug und Eimer sind funktional und klar. Zu gleichmäßig trockene Ockertöne, dünner Bewuchs, mechanischer Kachelrahmen. Erdschichten, feuchte Lehmflächen, kleine Spuren und Randvegetation.
- **Lager:** Sehr gute Requisiten (Sack, Fass, Holz, Pilze), aber Kiste überdimensioniert, Holz und Gold plastisch glänzend. Maßstab verkleinern, unregelmäßige Kanten und Lasuren; Inhalt und Deckelanimation erhalten.
- **Doppelspiegel:** Gut erkennbare zwei Flächen, aber Schmuckstück statt Ort: massives Gold, starkes Funkeln und wenig natürliche Umgebung. Zwei asymmetrische in Boden oder Stein eingebettete Spiegeltümpel mit moosigen Rändern; zwei Flächen eindeutig lesbar.
- **Tripelspiegel:** Drei Spiegel klar unterscheidbar, doch die goldene Fassung dominiert. Als natürliche magische Lichtung mit drei unregelmäßigen Spiegelbecken gemeinsam mit Doppelspiegel neu entwickeln.
- **Köhlerei:** Asymmetrischer Meiler, Arbeitsdach, Werkzeug und Kohle geben funktionale Mikrogeschichte. Gutes Vorbild für Handwerk, aber Sockel reduzieren, Farbkontraste etwas öffnen und HD-Master anlegen.
- **Kupfermine:** Lore, Schienen, Fass, Spitzhacke und bewachsene Felsen sehr gut erzählt. Leuchtende Kupferadern, plastisches Holz und dickes Goldornament zu dominant. Komposition beibehalten, malerische Materialoberflächen und ruhigere Lichtwerte.
- **Hauptstraße:** Weg klar, aber wirkt wie separater goldener Spielstein; Laterne, Kristalle und Zierstein sind zu uniform mit anderen magischen Motiven. Weg schräg und organisch einbetten, Spuren, unregelmäßige Pflasterung und Randbewuchs.
- **Tempel:** Märchenhafte Architektur vorhanden, aber Goldbesatz, lila Kristalle und Symmetrie ergeben stark polierte Fantasy-Ikone. Verwinkeltes kleines Heiligtum, verwittertes Material, vereinzelte Magie, individuelle Pflanzen.
- **Altar:** Ritual gut erkennbar, doch Gold, Sternenglanz und Kristalle konkurrieren mit Schale. Ältere unregelmäßige Steinstruktur, Wachsflecken, Kräuter, dezente Magie; von Schamanin klar unterscheiden.
- **Drachenhort:** Schlafender Drache und Knochen erzählen gut, aber dunkles 3D-artiges Rendering, scharfkantige Höhle, schwere Banner und Sockel. Bedrohlich bleiben, mit leichteren Schatten, sichtbaren Lasuren, organischen Felsen und klarerer Drachen-Silhouette.
- **Lichtung:** Schöne Waldtiefe, Lichtstrahlen, Blumen und Totholz; bewusst freier Mittelraum. Heller Rahmen bleibt geometrisch auffällig. Natürliches Grün erhalten, Licht nicht überbelichten; Bodenübergang lockern.
- **Naturwunder:** Riesige Lilie, Wurzeln, Bach, Moos und kleine Glockenblumen ergeben glaubwürdige botanische Magie. Vorbild für malerische Textur und organische Komposition. Etwas frischere Akzente und flacherer Rahmen.
- **Fallgitter:** Winde, Seil, Säcke und Gitter machen Funktion verständlich. Braungraue Werte liegen nah beieinander, gleichmäßige Steintextur. Grüner Bewuchs, warme und kühle Lasuren, markanteres Gitter; Rig erhalten.
- **Dorffest:** Zelte, Essen, Marktstand und Feuer passen zum Wuselziel. Sepia, dunkle Zeltinnenräume und ähnliche Stofffarben bremsen Feststimmung. Korallrot, gedämpftes Blau, gelbe Akzente und kleine festliche Objekte statt Banner.
- **Ruine:** Efeu, gebrochene Steine und umgestürztes Relief wirken plausibel, aber Tonwerte zu gleichmäßig und Steinblöcke sehr ordentlich. Frischere Vegetation, variablere Bruchkanten, Farblasuren und kleine Bodendetails.
- **Schamanin:** Birke, Rauchschale, Amulette, Tuch, Gefäße und abgelegte Kristalle erzählen eine Geschichte ohne Figur. Sehr gutes Vorbild für wuseligen Aufbau und asymmetrische Komposition; etwas mehr Farbdifferenzierung, weniger Sockel.
- **Wegelagerer:** Dichtes Dickicht, verborgene Augen, Seil und Beute funktionieren hervorragend. Olive-Braun zu monoton; Augen im kleinen Maßstab prüfen. Kühlere Tiefen, frischere Blattgruppen, klare dunkle Öffnungen, keine Figuren/Banner.
- **Bergkaserne:** Schmiedehof, Feuer, Waffen und Felsform verständlich; unornamentierter Boden passt zur späteren Welt. Zu gerade Architektur und plastische Steine im Vergleich zur Waldkaserne. Holz und Fels malerischer und unregelmäßiger.
- **Waldkaserne:** Locker aufgelöste Blattgruppen, unregelmäßiges grünes Dach, Holzarkaden, Kisten und Baum als räumlicher Teil des Gebäudes. Stärkste Referenz für gemalte Architektur und natürliche Bodenränder; Kontrast und Freistellung prüfen.
- **Gefängniskaserne:** Malerische unregelmäßige Mauern, Käfig und Nebendach erzeugen eine glaubhafte Szene. Fast ausschließlich Beige-Grau; kleine dunkle und grüne Akzente, Wärme am Tor, klarere Silhouette; Freistellung prüfen.
- **Fischgrund:** Keine eigenständige Illustration im aktiven Renderer. Neuer wuseliger Uferort als eigenes Motiv, nicht nur Kopie des Kristallvorkommens; kein bestehendes Artwork bewertet.
- **Kriegsfeld:** Keine eigenständige Umgebungsillustration im aktiven Renderer; dynamische Soldatensymbole. Terrain als dezente separate Landschaftsebene konzipieren, Kampfzustände und Lesbarkeit erhalten; keine statische Bildbewertung.


## Phase 02 – Visual DNA
Der verbindliche Arbeitsstandard ist in [Visual DNA / Style Bible v1.0](VISUAL-DNA.md) dokumentiert und unter `atelier/style/` visuell zugänglich. Die statischen Punktwerte bleiben als Ausgangsbefund erhalten; Animation und reale Mobilwirkung sind weiterhin offen. Keine Spielgrafik wurde ausgetauscht.
