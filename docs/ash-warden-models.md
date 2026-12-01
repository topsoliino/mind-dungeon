# Aschewärter / Ash Warden — Modellstudie

Vier editierbare Charaktervarianten ab Dungeon-Ebene 2. Diese erste Stufe
ändert **keine** Spawns, Trefferlogik, Animationstabellen oder Laufzeit-Assets.
Die Modellquelle ist `tools/build-ash-wardens.py`, welche unmittelbar den
Wächter-Builder `tools/build-player-sprite-study.py` importiert und seine
Armature-, fitted-, mesh-, profile-, limb-, plate- und Material-Pipeline nutzt.

| Variante | Waffe (lokale Länge vor Skalierung, ohne Kopf) | Spätere Kampfrolle |
|---|---:|---|
| short | 1.10 | Kurze, schnelle einhändige Schläge; naher Stich |
| medium | 1.52 | Mittlere Reichweite; diagonale und horizontale Schläge |
| long | 1.94 | Weite Schwünge und langer Stich; längeres Ausholen |
| morningstar | 1.43 | Zweihändiger schwerer Morgenstern mit starrem Schaft; Aufschlag in den Boden |

Die gleiche schwarze, eng geschlossene Rüstung bleibt als Fraktion lesbar.
Spitzhelm, gestaffelte Pauldrons, verlängerte Couter und Sabatons, echte
überlappende Platten, Pitting, Kratzer, Nieten und matt freiliegende Kanten.
Keine Plume, kein Schild. Helmspitze etwa 140 % der ursprünglichen
Wächterhöhe; Waffe bei dieser Körperhöhe nicht mitgerechnet.
Horn mit offenem Schalltrichter, verkorkte Feuertrankflasche am Gürtel.
Die drei Brandstäbe haben eine tatsächlich offene, kreuzförmige heiße
Stempelfläche. Der Morgenstern hat einen massiven, radial bestachelten Kopf
mit glimmenden Öffnungen.

## Blender

```sh
blender -b --factory-startup -t 4 --python-exit-code 1 -P tools/build-ash-wardens.py
ASH_WARDEN_PREVIEWS=1 blender -b --factory-startup -t 4 --python-exit-code 1 -P tools/build-ash-wardens.py
```

Der separate GitHub-Workflow `build-ash-wardens.yml` erzeugt die vier
`beta/art/ash-warden/ash-warden-<variant>.blend`-Dateien und je vier
640px-Ansichten. Körper, Waffen, Gürtelausrüstung und Vorschau-Studio sind
getrennte Collections; Rüstungsteile sind benannte Meshes mit echten
Wächter-Bone-Parents. Zusatzbones `Horn` und `Potion` sind für spätere
Requisitenbewegungen vorgesehen. Der default Guard ist eine statische
Zweihandpose, keine fertige Laufanimation. Die Waffe bleibt am rechten
Griff, die linke Hand wird über IK auf die Stabachse gesetzt.
Die Modellprüfung im Builder ist keine visuelle Abnahme.

## Nächste Stufe (Spezifikation, nicht implementiert)

- Idle, Walk, Run: Stab quer-diagonal vor der Brust, beide Hände fest am Schaft.
  Für den Morgenstern eigener schwerer Zweihandlauf.
- Stäbe: rechte Hand behält die Waffe; linke löst sich vor dem Ausholen und
  kehrt nach dem Schlag zurück. Je Länge unterschiedliche Bögen, Dauer,
  Trefferreichweite und Recovery. Separater gerichteter Stich.
- Horn: sichtbares Greifen und Ansetzen; ein klarer unterbrechbarer Wind-up
  vor dem Ruf-Event. Nur bereits vorhandene nahe Aschewärter alarmieren,
  keine Gegner aus dem Nichts spawnen.
- Trank: Waffe bleibt in rechter Hand, linke greift die Flasche; Feuerschaden-
  Buff erst am Trink-Event anwenden und zeitlich begrenzen.
- Morgenstern: beide Hände am Schaft, starkes Antizipieren aus Schulter,
  Hüfte und Rumpf; Schwung, Impact und Recovery. Separater Bodenschlag:
  Bodenfeuer erst am bestätigten Einschlag, zeitlich begrenzt und nur im
  Stockwerk des Gegners. Glühmaterial ist modelliert, Flammen und Feuerlache
  werden später als separate Laufzeit-FX implementiert.
- Danach echte Aktionsclips (24 FPS), Skin/GLB-Export und 32-Richtungs-
  Fallback über die vorhandene Gegnerpipeline; keine neuen Renderer pro
  Gegner. Visuelle Abnahme aus Front, Rückseite und Spielkamera vor Spawn.
