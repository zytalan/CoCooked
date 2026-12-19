# Critique 5: clean flat tree (2026-12-16)

Reviewed /mnt/project-files/design/tree-preview-clean/: t5, t5-growing, t5-highlight, t5-phone-390, t12, t80 and minis.

## Verdict
This version hits Alan's brief. It is clearly a tree (trunk, taper, leaves, canopy, fruit) and it is calm, flat and lighter than the headline. The t5 and phone versions are close to shippable. The remaining issues are mostly about labels and the canopy shape. They show up on t5 too, so fix them before Alan judges the final look.

## P0: affects t5, the size users see today
1. **Labels collide with the wood.** "Classic tiramisu with Marsala" sits on the trunk, "Alcohol-free tiramisu" runs over its own spur, and on t12 branches strike through the meta lines of Twist 6, Twist 4 and Original.
   - Give every label a paper text halo (`paint-order: stroke; stroke: #FBF6EC; stroke-width: 4px; stroke-linejoin: round`).
   - Avoid collisions against the limb geometry as well as other labels: nudge each label along its side, or flip it to the other side of its node.
2. **The canopy reads as bubbles.** You can see the individual circles (scalloped edges like clouds), and on t12 and t80 several circles float on their own below or outside the branches (t80 lower left and right, t12 lower right), so they look like polka dots.
   - Merge the circles into one smooth shape: fewer, larger circles, unioned, with the outline softened.
   - Clip the canopy to the crown's hull, so nothing sits below the lowest limbs or away from any branch.
   - Keep it at the current lightness or a touch lighter.
3. **The progress ring is too small to read.** At 1–2 cooks (Rum, Matcha) the tip looks like a white dot with an orange rim, which is nearly the same as a bud at a glance.
   - Make it about 16px with a visible light track (the full ring in #E6DAC6) plus the accent arc for 1/3 or 2/3.
   - It should be readable without the meta text.
4. **The highlight is too heavy.** In t5-highlight the whole trunk turns into a solid terracotta block, which is louder than the headline.
   - Keep the bark neutral and draw the lit path as an accent **centre stroke** about 35–40% of the limb's width, or use a light terracotta tint (#D9A48A).
   - Keep the 30% fade on the rest; that part is good.

## P1
5. **The trunk lit band looks like a split.** On t5 and t12 the band is wide and runs to the base, so the trunk reads as two strands twisted together. Make the band narrower (about 25–30% of the width), set it in from the edge, and fade it out before the flare.
6. **Big trees: the fan and rake are still there.** On t12, four long straight limbs leave the trunk from almost the same point. On t80, about 10 limbs come from one spot. The critique-03 fix still applies: a node with many children is a **stretch of stem**. Lengthen the leader and attach the children along it at staggered heights, alternating sides, with at most 2 from any one spot and at most about 5 scaffold limbs off the trunk. Limbs should be J-curves that sweep upward, not straight rods.
7. **Junction gaps on t80.** The lit band leaves pale slivers where the limbs meet (lower-left and lower-middle joins). Draw the lit band after all the base fills, or clip it to the union of the limb shapes.

## Minis (48px)
- The seedling and the 5-version minis are great.
- At 25 and 80 versions the mini becomes a green ball on a short stump, so it reads as a bush or broccoli. In mini mode, keep the trunk at 35% or more of the height, use the merged canopy shape instead of individual leaf dots, and cap the dots at about 12 (fruit first).

## Order
1–4 first, since they change the t5 Alan is looking at. Re-send t5, t5-highlight and the phone render. Then 5–7 and the minis.
