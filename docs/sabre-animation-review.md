# Sabre V4 animation review — first pass

Source is the approved, immutable V4 model in `beta/art/sabre-rebirth`. Animation assets are written to `beta/art/sabre-animation`. The current game continues using the old enemy until approval.

## Rig and cloth
- Rigid bone groups, separate radius roll, individually addressable fingers, jaw vertex group, attached weapon; two-bone analytic IK for legs/arms is baked into the deform rig. CTRL markers are authoring guides, not an interactive constraint-based IK/FK switch.
- Cloth panels are progressively weighted onto root and tip segments. World-space damped springs integrate four substeps and project endpoints against body capsules and the ground. This is a reduced-order secondary-motion simulation, not full surface cloth/self-collision. Review intersections with the legs and sword, especially spin, dash and ground hit.
- Death uses deterministic ballistic separation of the main bone groups, not per-rib rigid-body simulation. Review floor contacts and final resting arrangement.
- All actions are baked at 30 Hz. Loop clips receive preroll and matching endpoint poses. Root motion for dash, backstep and knockback is present in the preview; walk/run are in-place. A future game import should extract root motion/events separately, not infer collision from sprite pixels.

## Review
Atelier: `beta/sabre-animation-atelier.html`. Use the timeline, 0.1x speed, side camera, floor grid, camera-follow and rig overlay. Inspect:
1. Idle: stable feet, no floating weapon, no cloth twitch.
2. Walk/run: compare stance/swing, foot placement, counterrotation and shoulder rhythm.
3. Slash/double slash/dash/spin: anticipatory windup, grip, blade path, visible contact marker, recovery; no arm or blade intersections.
4. Hit/ground/backstep: clear direction and weight transfer; feet or body land on the floor, no teleporting.
5. Death: visible separation and settling; no geometry stretch or unacceptable penetrations.
6. Confirm fidelity against the approved static model and readable isometric silhouette.

A successful export confirms clips/skin/channels and file sizes. The Chromium test checks that all eleven animations can be selected and scrubbed and saves screenshots. Neither proves physical accuracy or aesthetic approval. The first-pass motions, cloth collision proxies and hand grips require actual visual review before final game rendering.
