# Mind Dungeon project instructions

## Art assets (user-approved production standard)

Before modelling, reworking, rigging, animating, baking or integrating any new character, creature, weapon, prop, furniture or architectural asset, read [docs/ART-PRODUCTION-STANDARD.md](docs/ART-PRODUCTION-STANDARD.md) and its relevant source references. This is the user's approved quality baseline across the project.

- Aim for detailed, believable materials and construction, readable at actual game scale. Preserve high-quality editable Blender masters; optimize only derived runtime assets.
- Match the sabre skeleton V4 model quality, not its specific form or palette. Use appropriately licensed authoritative source geometry if advantageous and credit it.
- Use isolated review and approval stages; preserve approved versions and avoid unrelated changes. Rig and animate only as required for the asset.
- For animated isometric assets, prefer verified offline sprites with consistent facing, ground anchors, bounded shared caches and gameplay-synchronized events. Adapt sampling and direction counts to the asset; do not claim a sprite stress test proves whole-game performance.
- Read the relevant existing generator/editor/runtime contracts before changing them. Do not silently deploy unapproved assets or overwrite accepted art. Report build, browser test, deployment, and actual visual verification separately.
- Approved sabre reference: model V4, animation V5.3 (revision 8, exact original V4 run), successful 32-direction gameplay sprite review. Do not revert to primitive or old stylized geometry to reduce runtime load.

## Repository access and implementation

The user explicitly confirms that GitHub access for `topsoliino/mind-dungeon` is available and expects direct implementation. For implementation or repair requests, first inspect the connected GitHub tools and actually fetch the relevant repository files. Do not claim that access is unavailable without attempting the relevant operation. If a real authorization or tool error occurs, report that specific error accurately rather than substituting a generic implementation brief.

For new opponents use the existing generated reference image before modelling; stop at each completed atelier (model, motion, gameplay sprite) and await explicit user approval before the next stage.

## Shared motion review (user requirement)

- Use **beta/motion-atelier.html** as the single canonical Motion Atelier for all opponents; register models in **beta/motion-models.json**, never create another opponent-specific Motion Atelier.
- Motion review must default to native offline-rendered video, never real-time high-poly WebGL. Use the shared manifest contract and **tools/bake-enemy-motion.html/.mjs** with 30 FPS MP4 and WebM, preserving original model geometry, materials, animation samples and secondary dynamics. Existing approved clips should be reused without rebaking unless the source changes.
- Old per-model pages are legacy review/detail tools only; preserve archived versions and their CI contracts. Use explicit opt-in for interactive 3D detail review, not as the default or fallback.
- The shared catalog supports independent model selection; verify real native playback, no GLB requests in the shared player, actual frame counts, source hashes and Pages deployment. Keep gameplay sprite integration a separate approval gate.
