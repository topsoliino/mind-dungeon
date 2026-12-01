# Sabre Rebirth: gameplay asset integration

Approved source: animation revision 8 (V5.3 with exact V4 run), model revision 4. The animation master remains untouched.

## Stage 1 — implemented: gameplay asset export

- Offline preparation verifies the source revision, exact animation-channel samples and joint names before/after geometry simplification. Maximum 400k triangles for the **bake process only**; no animated GLB is downloaded by the gameplay sprite player.
- Camera uses the existing dungeon isometric elevation (35.264°), 32 yaw directions, existing Guardian light palette and transparent background. 3.8-unit orthographic field gives room for sword arcs and falling fragments. At displaySize 136.5 px, the model's nominal world-height matches the old 116px/3.23 field ratio.
- 128px cells, four 8-direction WebP pages per clip; no page exceeds 4096x1024. Run uses all 23 unique source frames at 30 Hz; other clips use up to 32 samples (about 20 Hz, idle 7.5 Hz, death limited by page size). These are sprite sampling rates, not game FPS.
- 44 pages are validated for visible non-clipped cells, clip metadata, dimensions, and actual browser decode. The preview loads each page through the same bounded runtime cache. 48 MiB is the estimated decoded RGBA cache budget; browser overhead and Phaser textures would need separate measurement.
- Root displacement is removed horizontally in each baked pose and exported as cumulative world-space local X/Z samples. Vertical movement remains authored. Combat simulation must apply deltas through collision-aware movement exactly once.
- Build artifacts are published only after the 11-clip, 44-page browser test and the 32-enemy Canvas 2D smoke test pass. The stress test is not a dungeon FPS benchmark.
- Review: `beta/sabre-game-atelier.html`. The current dungeon, bow skeleton, old fallback atlases, and approved Blender source are not modified.

## Stage 2 — next integration gate

Introduce the new sabre variant using the shared sprite page cache, with combat action times driven by the exported manifest:
- slash: damage contact .43s
- double_slash: contacts .43/.98s, avoid old six-hit combo logic
- dash_slash: movement starts .26s, contact .59s
- spin_slash: contact .76s, lock authored facing / don't add a second visual full rotation
- backstep: takeoff .24s / landing .63s
- hit and hit_ground: distinguish ordinary stagger from knockdown; allow appropriate cancel and invulnerability rules
- death: full 2.533s, corpse fade begins after visible settling
- walk/run: movement state and rate based on actual distance, not per-render call

Existing ladder climbing and ghost-vessel throwing are not part of the eleven approved clips. Create/approve corresponding new rig animations or explicitly decide how to handle those mechanics before replacing the old melee skeleton across all generated floors. Do not mix the old and new visual models mid-action. Validate directional alignment, collision, action contact timings, multiplayer authority, stairs, corpse rendering and representative 30+ FPS on target devices before enabling by default.
