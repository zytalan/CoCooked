# Critique 4: clean, Apple-like tree (2026-12-16)

Alan's feedback (14:09): the current tree is not bad, but it looks bold and heavy. He wants it clean and simple, the way Apple's design language would draw a tree.
**This replaces** the botanical pen-and-ink direction from critiques 1–3: no bark texture, hatching, collars, roots, soil mound, drawn leaves, blossoms or glossy fruit.

## Principle
Keep the realism in the **geometry**, not the rendering. The layout work stays: a central leader, tapering limbs, an upward sweep, staggered junctions, children spread along a stem. That is what makes it feel like a tree. Draw it the way Apple draws a chart or a route line: flat, quiet and precise, with lots of white space.

## Branches
- Flat single-colour fill. No highlight, hatching or texture. Use one warm neutral (e.g. #B9AC9E on paper, or ink at about 35%). The tree should sit back, and the data should come forward.
- Keep a **gentle taper**, but much thinner: trunk about 8–10px at t5 (now about 28px), tips 1.5–2px. Round caps, smooth joins, no collars or flares.
- Curves: one smooth cubic per limb with the same tension everywhere. No wobble or kinks, or at most a very subtle one.
- Ground: a single 1px hairline, or nothing. The "Italy · the original" label sits under the trunk base in small secondary text. Use the body sans, not Caveat.

## Versions (nodes)
- Use simple circles, 12–14px, with a 44px hit area.
- Show the stage as a **progress ring toward 3 cooks**, like Apple's Activity rings. It is instantly readable and needs no legend.
  - New (0 cooks): an empty ring outline in the neutral colour.
  - 1–2 cooks: the ring fills 1/3, then 2/3, in the accent colour.
  - Ranked (3+): a solid accent dot. The rating sits in the label.
- One accent colour only (terracotta #B4532A, or herb green, whichever the site's tokens pick), used **only** for progress, ranked dots and the highlighted path. Everything else is neutral.
- "+ Twist this" on hover or focus: a dashed ring with a "+" at the end of a thin dashed stub.

## Labels
- No cards, no borders, no leader lines. Put the text right beside each node: title 15px semibold in ink, meta 13px in secondary grey (e.g. "New · needs 3 cooks", "★ 4.6 · 5 cooks").
- Big trees: label only the ranked top 5 and show the rest on hover or focus. This keeps the inline rule from critique 3.
- Use the site's sans (Source Sans 3) for labels. If Fraunces appears anywhere in the tree, it is only in the page title above it.

## Interaction and motion (this is where an Apple feel comes from)
- On hover or focus of a node, its path from the root warms to the accent, the rest fades to about 30%, and the node scales to 1.15 with a soft spring.
- Grow-in: limbs draw in by depth (stroke reveal) and the nodes fade in last, about 700ms total. Turn it off under prefers-reduced-motion.
- Selected version (recipe page): its path stays in the accent colour and the node gets a larger ring.

## Small sizes
- **Home card mini tree:** the same drawing at about 48px, branches 1px, nodes 4px dots (accent if ranked).
- **Recipe page lineage twig:** a vertical line with dots from the root to this version, each dot linked. Same stroke, same ring style.
- **Logo:** one continuous stroke, a stem splitting into two branches, with one accent dot. No circle badge needed. It should look as clean as an SF Symbol at 16px.

## Beyond the tree: flag for Alan
"Apple-clean" also pulls against parts of the Kitchen notebook kit: the Caveat handwritten notes, the hard offset shadows (6–8px 0), the 1.5px dark borders and the hand-drawn feel. If the tree goes clean and the rest stays notebook-style, the site will feel split. Recommend:
- remove the offset shadows and dark borders, and use hairline #E6DAC6 borders or soft shadows (0 1px 2px plus 0 8px 24px at low opacity)
- drop Caveat, or keep it to one note at most
- keep the paper colour, Fraunces headings and terracotta accent for warmth
Worth asking Alan in one line before the page mockups.

## Review checklist for the next render
Flat neutral branches, trunk at most 10px, ring nodes, one accent colour, no cards or leaders, hairline ground, hover path highlight, t5 and t80 both calm at a glance.

---
## 04b amendment (14:11): clean, but still clearly a tree
Alan: "don't make it too clean that people can't see it as a tree anymore… not just a couple of lines connecting the dots."
The target is **flat-vector illustration**, like Apple's own app illustrations or a refined emoji/SF-style tree. Not a node-link diagram, and not a pen-and-ink plate. Revisions to the points above:

**Must keep (these make it read as a tree):**
- A real trunk. It is clearly thicker than the limbs (about 16–20px at t5, not 8–10), with a smooth flared base where it meets the ground. Use a simple shape, not root lines.
- Limbs that taper and curve upward.
- **Flat leaves.** Each tip gets a small cluster of 2–3 almond leaves: flat fills in two greens, no outlines, no veins. Leaves are the strongest "tree" signal.
- **A soft canopy.** Behind the crown, add a very light flat canopy silhouette made of overlapping circles that follows the crown outline (green, about 10–15% opacity). It gives the crown volume in one quiet shape.
- Bark as **two flat tones**: a base brown plus a slightly lighter lit side as a solid band. No hatching or texture.

**Stage markers:** keep the progress idea, but make it botanical and flat:
- new = leaf bud (a closed pale-green almond)
- 1–2 cooks = open leaves, with a small progress ring around the tip
- ranked = a flat terracotta fruit circle with one tiny leaf (no gloss or highlight dot)

**Still drop:** outlines on everything, hatching, bark texture, collars, root lines, the soil mound, glossy fruit, blossoms with petals and stamens, cards and leaders.

**Ground:** a soft flat ellipse shadow under the trunk (like an app icon's ground), not a hairline and not a mound.

**Two tests for the next render:**
1. Squint/48px test: at home-card size, does it still say "tree" instantly?
2. Calm test: next to the page's text, does the tree feel lighter than the headline? If not, reduce the weight before adding detail.
