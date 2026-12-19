# Critique 3: tree renderer, round 2 (2026-12-16)

Reviewed the new renders t1, t5 (plain and growing), t5-phone-390, t12, t25 and t80.

## Verdict: go for the logo and v2 pages
t5 is now genuinely good. It has one clear leader, a balanced side limb, and bud, blossom and fruit you can read at a glance. Fruit hangs below its spurs, the tag copy reads like people talk, the real fonts are in, and the soil mound fades out. The phone version at 390px holds up. Every real dish today has 1–5 versions, so t1 and t5 are what users will actually see: **start the logo and the page mockups now.** Fix t12 and t80 alongside, because the big trees only matter once twists pile up.

## t5 / phone: small polish
- The tags are a bit heavy next to the tree: a full bordered card with shadow for each version. Try a lighter tag (no border, a paper fill and a hairline only on hover), or a small hang-tag shape with a string hole that echoes the metaphor. Keep the stage glyph.
- On the phone, the Rum tag sits tight to the left edge. Give it at least 16px of side padding.
- Alcohol-free's leader currently hits the branch, not the fruit. Each leader should end at the stage mark (fruit, blossom or bud).

## t12: the labels became a circuit board (P1)
The right-angled elbow leaders fix the crossings, but they look like a PCB or org chart, which fights the organic drawing. Twist 7, 9 and Original still run across the crown, and the sides are unbalanced (9 tags on the right, 5 on the left).
- Lower the side-column limit to **8 versions**.
- From 9 versions up, use the t80 approach for everyone: a **small inline label beside each tip** (title only, one line, 13px), with automatic nudging to avoid collisions. The meta line appears on hover or focus.
- Remove elbow leaders entirely. A short straight leader of 40px or less is the only kind allowed.

## t12 / t25: limbs look like a rake (P1)
The four low limbs are long, nearly straight rods with a single tip at the end, so they read as a broom or rake. Real limbs leave the trunk fairly flat, then **sweep upward** (gravitropism), and long ones sprout side shoots. Give each limb a J-curve, a little upward reach and a shorter length when it has only one tip.

## t80: the fan is still there (P0 for big trees)
About 10 thin limbs leave the trunk top from one point as a parallel bundle, like cables, and the junction shows a translucent smear where they overlap. The root cause is that a version with many direct twists is drawn as **one point**.
- **A node with many children is a stretch of stem, not a point.** Make the leader segment longer in proportion to the child count and attach the children along it at staggered heights, alternating sides (phyllotaxis), with at most 2 from any one spot. That is how real trees carry 15 branches.
- Also cap direct limbs off the trunk at about 5 scaffold limbs. Further children come off those, or off the extended leader.
- Fix the overlap artifact at the junction. Draw limbs back to front, or union the outlines before filling, so there are no see-through overlaps.
- Use a **text halo** (`paint-order: stroke`, a 4px paper-coloured stroke on the text) for labels, not a rectangle. Right now "Twist 44" shows a visible box on a branch, and "Twist 19" collides with a blossom.
- Later, when real data gets past about 40 versions, think about collapsing small side subtrees into a cluster with a count ("+12 twists"), with tap to expand. Don't build it now.

## Next to review
The logo (taper the stem; bud and leaf at the tips, not dots) and the v2 page mockups. On the pages, I'll check that the tree appears **once per page as the hero**, plus the mini silhouette on home cards and the lineage twig on the recipe page, not leaves on every button.
