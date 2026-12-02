# Archer V4 model -> V1 motion review

Model V4 approved by user. Do not edit the source .blend or live archer. Source static GLB SHA-256: 21c14bef25d37023fc55d1f57b42cbf3d13de6786b755e97471de401a93777f6. Animation copy: tools/animate-archer-rebirth.py; output beta/art/archer-animation/. Motion Atelier: beta/archer-motion-atelier.html.

## Rig and authoring
79 model blueprint bones + eight bow flex sections + two forearm roll helpers + one movable actual quiver arrow + four non-deforming authoring markers = 94 bones (90 deforming). Original bones and armour rigidly weighted; cloth and attached ornament blended over existing robe/cape chains. Six skinned mesh layers. Analytic IK with explicit hand and bow axes; the bow stays parented to the approved left-hand socket. Right-hand extraction uses the actual quiver transform and thumb/index pinch landmark. One original arrow and its fletching are temporarily moved from the quiver, then scaled to a near-zero invisible size at release. No flight. The nock is separate from the grip. Partial draw for quick shots, deeper draw for kneeling shots. Eight-segment flex approximates stave curvature; two string bones follow both tips and the moving nocking point. Not a physical bow FEM model. Cloth uses damped spring bones, capsule proxies and floor constraints; no full cloth/self-collision simulation. Death is deterministic group separation with approximate ground support, not a rigid-body dynamics solve.

## 30 Hz clips and events
| Clip ID | Duration | Contract |
|---|---:|---|
| idle | 3.2 s | relaxed bow carry, gentle secondary motion, loop |
| walk | 1.2 s | gait loop |
| run | 0.8 s | athletic gait loop |
| quick_shot | 1.3 s | moving extraction at frame 10, nock 19, release 25; partial draw .58 |
| kneel | 1.2 s | right knee down, left foot planted, bow ready; knee event 25 |
| rapid_fire | 3.1 s | kneeling three-shot sequence, releases at 21/50/79; .80 draw |
| back_roll | 1.2 s | rearward somersault; 1.55 m root motion |
| roll_shot | 2.5 s | same roll followed by immediate quick-shot; release 61 |
| angled_shot | 1.4 s | kneeling aim 45 degrees sideward, 22 degrees bow cant; release 29 |
| hit | .7 s | recoil and recover |
| hit_ground | 1.7 s | knockdown and settle |
| death | 2.6 s | collapse, disarticulate from frame 29 |

Frame offsets are zero-based in the manifest and converted to Blender's one-based marker frames. Gameplay must later spawn exactly one projectile per release event; the angled shot exports aimYawDeg and bowCantDeg, not a simulated curved trajectory. Horizontal root motion is exported for later collision-driven integration. The arrow remains on the original quiver in non-firing states; no visible flying arrow. Firing clips may replenish the visual quiver between shots. Kneeling ready pose is a transition with a held end state, not a new loop.

## Review and validation
Build workflow verifies exact source hash, skin/joint/animation counts, release markers, arrow held/hidden state and grip error; records right-hand/string gap, string length range and right knee height in clip audits. Native isometric MP4s use full exported model and are baked in four parallel groups at 720x720, 30 fps. Actual H.264 frames and browser playback are validated before isolated publication. Visual grip, quiver withdrawal, bow-body clearance, knee contact, roll floor clearance and transitions still require human review. The rig markers are not a complete interactive IK/FK control system; the deformation is baked. Review source does not prove complete contact or collision. Stop after the Motion Atelier and require explicit user approval before any directional gameplay baking or dungeon changes.

## V2 shooting revision

User reference: extended bow arm, draw arm at shoulder height, rearward elbow and sustained tension through release. Changed: quick_shot, kneel, rapid_fire, roll_shot, angled_shot. All other seven V1 actions imported exactly from publication commit 23eb35fbbee8a8d22ab0917a869c3fa59839b61c, including cloth and bow curves. Their original MP4 and WebM files are copied byte-for-byte; motion-v1 retains the comparison set. The model master and release timings are unchanged. V2 uses shoulder-relative extension targets, aligned torso and independent head aim, rearward elbow pole, and a draw-hand anchor held independently of the snapping string. Audits at release and the preceding two frames check left elbow angle >=165°, right elbow posterior to chest, and pre-release pinch/nock error <25 mm. These thresholds are review gates for the fictional rig, not a physical archery model. Actual visual quality and collision clearance still need review.

## V3 user review corrections

Approved and preserved exactly from V2 publication d8ffc41dbea1038fc4e564b0e2fcef7c27614399: idle, kneel, back_roll and death. The previous master is opened directly and those Action datablocks retained, including all cloth curves. Their original videos are copied byte-for-byte; motion-v2 archives the comparison set.

Changed clips: walk, run, hit, hit_ground, quick_shot, rapid_fire, roll_shot, angled_shot. Locomotion uses opposite-foot displacement for shoulder-led arm swing and shallow elbow flexion. Shot timelines now contain explicit aim_hold events and tension plateaus. Quick shot: 57 frames (1.90 s), aim 29–43 (0.467 s). Rapid fire: 135 frames (4.50 s), each hold 11 frames (0.367 s), releases 35/79/123. Roll shot: 93 frames (3.10 s), hold 65–79. Angled: 62 frames (2.067 s), hold 31–48 (0.567 s). The moving quick shot briefly plants for the aim plateau. Draw-hand routing uses an exterior chest-local ellipse and shoulder waypoints, with the string line offset toward the front of the chest, not through the torso. Chest/forearm clearances are recorded using simplified proxies; not full mesh collision. V3 hit increases recoil and recovery asymmetry. Knockdown is a connected, side-lying fall with whole-body rotation and approximate floor goals rather than a standing torso tilt. Automated checks require positive contralateral gait correlation, long elbows, >=11 aim-hold frames, original V2 release criteria, and a horizontal low final torso. Actual visual clearance, cloth and contact still require human review. No gameplay changes.
