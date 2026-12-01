# Sabre Rebirth — model review and rig design

**Gate:** approve geometry and material appearance before binding or creating actions. Do not replace the live skeleton. The only inherited contract is standing height (~1.9 world units). New Blender source: `tools/build-sabre-rebirth.py`; outputs: `beta/art/sabre-rebirth/`. Interactive review: `beta/sabre-atelier.html`.

## Model review
- Inspect front, side, back and isometric silhouette, then zoom into skull, hands, ribs and the saber grip. Compare against the generated reference. Look for actual cavities, distinct arm/shin paired bones, chipped armor, fabric thickness, visible chain links and separation of steel/bone/cloth/leather.
- Inspect neutral clay and wireframe modes and hide each category to check concealed anatomy.
- Inspect both studio and dungeon lighting; oxidation should read as localized rough texture rather than flat orange paint. Review UV seams, normal map direction, metallic response, cloth weave and bone staining.
- A generated model is not a hand-sculpted reproduction of the concept. Judge proportions and detail before approval. No animation or gameplay acceptance is implied by a successful static build.

## Rig design for phase two (not implemented)
The source already creates an unbound named armature and assigns every model part a `rig_target`. It is a blueprint, not a fully functional control rig.

| Subsystem | Planned rig and binding |
|---|---|
| Root and locomotion | Ground root and motion root, separate pelvis COG, foot IK/FK with toe/heel pivots, foot lock and foot roll, knee pole controls, root motion export test |
| Spine and head | Pelvis, lower/upper lumbar-thoracic segments, chest, neck and head with independent twist and counterrotation; jaw hinge with limited range |
| Shoulder girdle | Separate left/right scapula and clavicle helpers, anatomical shoulder socket, shoulder lift/protraction; plate armor should track scapula and avoid the neck |
| Arms | IK/FK blend, elbow pole, upper arm twist, forearm roll, radius/ulna relative pronation and supination using a dedicated twist helper rather than twisting a single rigid forearm |
| Hands | Five articulated digits, thumb opposition, individual phalanges, hand cupping and grip pose; use a saber socket and constraints for grip, test finger intersections |
| Legs | Femur, shin (tibia/fibula), patella follow, ankle, metatarsal/toe flex, planted foot inverse kinematics |
| Bones and armor | Mostly rigid per-element binding; sockets must rotate without stretching the bone geometry; ribs attached to relevant thoracic segments, not smeared by automatic weights; armor follow helpers and collision-tested hinge motion |
| Cloth | Seven cape chains and separate front/back skirt chains plus hood/weapon ribbon; weight gradient per strip, secondary inertial motion or simulation, collision proxies against shoulders, pelvis, legs and weapon |
| Weapon and loose metal | Weapon socket and optional secondary hand IK, chain/medallion swing helper chains; preserve grip and blade clearance through wind-up, contact and recovery |
| Export | Separate control rig from deform/export skeleton, bake constraints to deform bones, then test GLB and sprite atlas; optimize object count/material sharing only after model approval |

## Acceptance after rigging
1. No dislocated anatomy, stretching rigid bone surfaces or collapsed joints at 0–120° elbow flexion.
2. Anatomically plausible pronation/supination, thumb closure and weapon grip. No sliding sword.
3. Foot contact and root travel match; toe-off and impact clear; shoulders and pelvis counterrotate.
4. Cloak and chainmail do not cross through major body/weapon surfaces in combat poses.
5. Silhouette and direction readable from the gameplay camera; no backward facing.
6. Only after these checks should actual game animation clips be made and integration be considered.
