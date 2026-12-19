# Critique 2: tree renderer preview (2026-12-16)

Reviewed: t1-bibimbap, t5-tiramisu, t5-tiramisu-growing, t25 and t80 in /mnt/project-files/design/tree-preview/, plus family-tree.ts.

## Verdict
This is a big step up. It now reads as a real tree: the branches taper, the bark is brown with a lit side and hatching, the growth stages show, and the roots sit at a soil line. The seedling for a single version is charming, so keep it exactly as it is. The renderer is the right foundation. The fixes below are composition and labelling, not a restart. Get the P0 items done before you move on to the logo and page mockups, because every page will reuse this drawing.

## P0: fix before moving on

1. **Labels in big trees.** On t25 the long dotted leader lines curve across the whole crown. That is the noisiest thing in the drawing. On t80 only 9 of 80 versions get a tag, picked seemingly at random.
   - With 12 or fewer versions, use a side column of tags with **straight horizontal** leaders, sorted by tip height so no leaders cross. Each tag goes on the same side as its tip.
   - With more than 12, drop the side tags. Label only the ranked fruit (top 5 by rating) with small inline tags next to the fruit, and show every other name on hover, focus or tap in a tooltip card.
2. **Spread the first limbs along the trunk** (you already noted this). Also cap limb angles at about 20–65° from vertical. On t25 and t80 the outer limbs leave almost horizontally and droop out like tentacles or a hand fan. Where many limbs meet, blend them into a smooth flare and stagger them in height. Today they read as a stiff bundle of sticks bolted to the trunk top.
3. **Balance t5.** Alternate the sides as you climb the leader (left, right, left), like a real sapling. Then the tags split across both sides.
4. **Fonts.** In the PNGs the tags and the soil label render in a Times-like fallback, not Fraunces, Source Sans 3 or Caveat. In the app, render the SVG **inline in React**, not as an `<img>` or data URL, so it uses the page's web fonts. Check this in the first preview.
5. **Make every tip a link** (`<a>` inside the SVG, or HTML buttons over it), with a focus ring and an aria-label such as "Matcha tiramisu, twist of Eggless, 2 of 3 cooks". The SVG gets role="img" with a one-line summary, and the List toggle stays next to it. I don't see any aria or links in family-tree.ts yet.

## P1: realism and clarity

6. **Make the stages easier to tell apart.** At small sizes the pale bud and the green "leafing" cluster look almost the same. Use the botanical sequence **bud → blossom → fruit**: a small cream 5-petal blossom for 1–2 cooks. Then each stage differs in shape *and* colour. Fruit should **hang below** its spur on a short stalk (gravity), not sit beside the twig.
7. **Remove the stubs.** The short dangling cut-off twigs (e.g. on the left of Matcha's branch and right of Alcohol-free in t5) look like broken branches or thorns. Delete them, or turn them into tiny leaf buds.
8. **Roots.** On t80 the surface roots are flat wedges lying on the soil. They should taper and dive under the soil line, so the soil hides part of them. Three roots are enough.
9. **Soil.** The soil is a hard-edged beige rectangle that ends abruptly, so it looks like a pasted label. Make it a low mound that fades out at both ends (or an irregular hand-drawn ground line across the full width with a soft wash under it).
10. **Ghost bud.** The dashed terracotta "twist this" stroke off Rum looks like a rendering bug. Show the ghost bud only on hover or focus of a tip: a dashed bud outline with a small "+" and the tag text "Twist this".
11. **Write tag copy for people.** Replace "bud · 0 of 3 cooks" with "New · needs 3 cooks". "1 of 3 cooks" can stay as it is. Replace "ranked · 5 cooks" with "★ 4.6 · 5 cooks". Put a tiny stage glyph (bud, blossom or fruit) in each tag so no legend is needed.
12. **No ellipsis.** "Eggless tiramisu with whipped…" should wrap to two lines. The tags have room.

## P2: next, while doing pages
- **Path highlight:** pass `highlightId` to the renderer to warm the bark (thin terracotta edge) from the root to that version and fade the rest to 60%. The recipe page's lineage twig and the dish-page row hover both need this.
- **Mini silhouette mode** for home cards: ink-only, about 48 px, no tags or roots, and fruit as dots.
- **Grow-in animation:** trunk → limbs by depth → buds, about 800 ms, turned off under prefers-reduced-motion.
- **Fallback randomness:** `limb()` falls back to `Math.random` when no rand is passed. Every call passes one today. Make rand required so a tree can never change shape between server and client renders, which would cause a hydration mismatch.

## Go / no-go
Fix P0 items 1–5 and items 6 and 9 from P1, then re-render t5, t25 and t80 at desktop width and t5 at 390 px. After that it's fine to start the logo (reuse this bark and bud drawing for the twig mark) and the v2 page mockups.
