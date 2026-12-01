# Skeleton archer — model review V1

Quality standard: [ART-PRODUCTION-STANDARD.md](ART-PRODUCTION-STANDARD.md).

The generated reference **skelett_bogenschütze_im_ruinenkorridor.png** was inspected before modelling. Retain the exposed ribcage, worn layered light armour, diagonal harness, back quiver, long asymmetric ragged textiles and recognizable archer silhouette. Explicit user overrides: **no headwear**, slate-blue longer robes, pale birch longbow. No glowing eye dots. Approximate body height 1.85–1.9 units, same scale family as sabre.

The independent builder adapts the already verified BodyParts3D anatomy workflow (CC BY-SA 2.1 JP; attribution in export), with unified skull, separate jaw group, 12 rib pairs, actual anatomical joints and material-dependent 512px PBR maps. All clothing/equipment is archer-specific: lower mantle, split layered robe, long back drape, seams, frayed threads and holes, light forearm and shin protection, leather straps, hollow diagonal quiver with ten individually feathered arrows, continuous 1.63-unit birch stave with longitudinal wood grain, wrapped grip and anchored flax string. Left-hand bow socket and limb/string/quiver/cloth chain placeholders are included for future binding. The neutral modelling pose does not establish a validated closed firing grip or working bow deformation; those are animation-stage requirements.

## Approval gates

1. **Model Atelier**: beta/archer-atelier.html. Inspect actual static Blender renderings, orbit, layer toggles, clay/wire and lighting. Do not bind/animate until user approves.
2. **Motion Atelier**: after explicit model approval; create and review appropriate locomotion, draw/nock/release, recoil, multi-shot, retreat, hit, death, ladder and vessel actions as required. Review weapon attachment, string and arrow contacts; archive accepted clips.
3. **Gameplay Sprite Atelier**: after explicit motion approval; offline transparent directional sprite assets, root-motion separation and actual browser tests. No live dungeon replacement before user approval.

Source: tools/build-archer-rebirth.py. Output exclusively beta/art/archer-rebirth/. Existing bow and sabre game assets remain unchanged. The concept is a visual reference, not a claim of exact sculpt reproduction.
