# Sabre animation revision 5

Comparison source: archived V4 isometric videos and normalized contact sheets in `beta/art/sabre-animation/motion-v4` and `review-v4`. V4's rendered samples confirm a better grounded collapse and more convincing stride, but reveal abrupt foot transitions, weapon silhouette occlusion, somewhat stiff head/free-arm response, and remaining debris-settling issues. Full V4 media published while V5 source was being prepared. Review is from sampled poses, not continuous video playback.

## 15 major changes
1. Continuous Hermite foot recovery instead of stop-start ease between individual poses.
2. Asymmetric swing-foot height curve with smooth return to ground.
3. Pelvis height correction for reachable support targets and planted legs.
4. Smoother flight-phase envelope without losing airtime.
5. Support-side lateral weight transfer aligned to the stance phase.
6. Reusable start/end ready pose for attack, hit and jump clips, while retaining root displacement.
7. Single slash: earlier hip drive, longer windup reach and extended front cutting arc.
8. Double slash: linked recovery and earlier second hip reversal.
9. Double slash: larger alternating weight transfers through both hits.
10. Dash slash: faster middle acceleration, forward trunk projection and controlled braking.
11. Spin slash: more compact anticipation, wider blade radius and revised rotational timing.
12. Torso blade-clearance heuristic tests curved blade samples and chooses limited outward wrist adjustments.
13. Hit: sharper recoil followed by delayed compression and controlled recovery.
14. Knockdown: secondary contact/rebound and flatter final body pose.
15. Backstep: deeper preload, stronger extension, staggered leg reach and stronger landing absorption.

## 15 fine changes
1. Heel-strike angle increased slightly.
2. Toe-off pitch and swing-to-contact pitch made continuous.
3. Locomotion load envelope refined.
4. More stable, phase-periodic head tracking rather than arbitrary time-dependent sway.
5. Small natural outward toe angle for both feet.
6. Shoulder pendulum neutral angle slightly reduced.
7. Smaller forearm lag at the reversal.
8. Weapon-arm abduction slightly increased for clearance.
9. Free-arm abduction reduced for a relaxed silhouette.
10. Wrist rotation range tightened.
11. Free-hand finger flexion varies subtly with movement.
12. Left forearm roll is phase-periodic and reduced.
13. Cloth simulation uses five substeps and differentiated damping for roots/tips.
14. Cloth velocity projected tangentially to the segment constraint to avoid energy accumulation.
15. Death debris: slower horizontal settling, differentiated rotation times and distinct skull spread.

## Review and limitations
The 30 changes are in `tools/animate-sabre-rebirth.py` revision 5. The same 11 clip IDs, 30 Hz bake, V4 model, textures, rig topology, and gameplay are retained. The Motion Atelier automatically compares the latest revision against its archived predecessor. The new clearance and support tests are geometric heuristics, not full contact or self-collision simulation. Visual acceptance requires checking the V5 rendered clips.
