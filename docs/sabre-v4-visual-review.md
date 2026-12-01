# Sabre animation V4 — visual review

Source: actual published isometric V3 videos, archived under `beta/art/sabre-animation/motion-v3`; extracted contact sheets under `review-v3`. Reviewed all 11 clips as frame sequences; the longer clips' final sections additionally sampled with end images. Not a real-time motion capture study.

Visible V3 issues: small locomotion silhouettes, sword disappears against ribcage during crossing strikes, free arm tucked near torso, knockdown finishes seated, death pieces and sword spread beyond frame with some visually suspended. Changes below are implemented in the animation source; visual acceptance requires V4 render.

## 15 major corrections
1. Walk: longer anterior/posterior foot travel.
2. Run: enlarged stride with delayed trailing-foot reversal and early knee recovery.
3. Run: more pronounced ballistic vertical displacement (0.075 m).
4. Run: stronger forward torso lean and forward pelvis shift.
5. Locomotion: greater shoulder-led arm excursion, less elbow flexion.
6. Locomotion: sword carry directed low/outward, follows swing.
7. Sword: bounded forearm pronation separates axial rotation from wrist flexion.
8. Attacks: spherical blade-direction interpolation with explicit frontward waypoints.
9. Single slash: larger visible windup, forward reach, cross-body follow-through.
10. Double slash: broaden linked first strike and reverse cutting arc.
11. Dash: clearer forward cutting extension and flight.
12. Spin: planted pivot position compensated for root yaw; wider sweep.
13. Hit: sharper recoil with independent free-arm response and wider catch step.
14. Knockdown: faster actual horizontal collapse, head follows torso, legs extend, arm braces closer to ground.
15. Death: parent-first world transforms, support-point collision floor, flatter orientations and smaller debris spread.

## 15 fine corrections
1. Boot sole support points compensate ankle pitch.
2. Toe-off pitch rises later in stance.
3. Swing foot height has asymmetric recovery.
4. Subtle idle weight shift increased.
5. Idle feet slightly widened/staggered.
6. Idle free hand lowered away from waist.
7. Idle sword grip rests lower and farther out.
8. Hip/knee hinge plane stabilized during leg extension.
9. Knee pole less lateral.
10. Arm reversal timing refined (smaller forearm lag).
11. Minimum elbow reach raised; elbow pole lower and less flared.
12. Fingers: relaxed free hand, slightly firmer sword grip.
13. Cloth: softer distal springs and firmer attachment springs.
14. Cloth: more damping, four constraint passes, higher ground clearance.
15. Death: small damped floor rebound rather than abrupt stop.

The isometric Motion Atelier supports synchronized V3/V4 playback, single frames, speed and scrubbing; model, textures, rig asset, and live gameplay unchanged. Ground constraints are approximate proxy geometry, not a fully physical rigid body simulation. Video review and build validation are distinct.
