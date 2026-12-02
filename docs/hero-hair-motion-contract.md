# Hero hair V1 — secondary-motion contract

Approved bald base assets remain immutable. Each hairstyle has a dedicated GLB for static review, and each gender has a Blender master with the five independent collections fitted to the same body. The atlas pipeline must retain this separation until hair and animation approval. Hair colour is black; future tint variants should share geometry.

Guides JSON uses Blender world metres in the exact source master mesh vertex order (not glTF vertex order). Each dynamic lock records ordered ring indices, pinned root rings and centreline samples. HeadPinned and SecondaryMotion groups exist in the Blender source; these are preparation, not finished skin weights. Use head-local guide coordinates and a small set of coherent spring chains per region when rigging, then interpolate guide weights across rings. Short scalp hair follows the head rigidly; longer loose locks, temple locks, ponytails and long plaits receive damped secondary movement. Keep braided bundles coherently constrained rather than simulating each sublock independently. Collision proxies for head, neck, shoulders, upper back and equipped armor are required. No runtime simulation or motion bake is included in V1.

For later sprite LOD, preserve silhouette and coarse directional hair masses; remove microdetail only in the derived bake. Avoid the temporal aliasing seen on rat fur.
