# Critique 6: conceptual branches, not a tree (2026-12-16)

Alan, 9:18 AM Toronto: keep the idea of branches, but it **doesn't have to look like an actual tree**. Make it conceptual, simple, linear and thin, like Apple's simple, classic design. People should know immediately that these are recipe branches, and the branches should be easy to access. Use a literal tree only where it's necessary.
**This replaces critiques 1–5 on rendering.** Drop the bark, trunk, canopy, leaves, fruit, soil and ground shadow. The layout logic can stay (parent→child, staggered, no crossings).

## The idea in one line
A recipe's family is a **thin branching line**: one main stem, with each twist curving smoothly off its parent. It feels like a twig because of how the lines split, not because of any drawing on top.

## Lines
- 1.5px strokes in a warm neutral (#CDBFAE on paper). The highlighted path is 2px in the accent colour (#B4532A).
- Each split is a **smooth quarter-curve** (radius about 14–18px) leaving the parent line. No right angles and no diagonals. That soft split is the only "organic" cue, and it is enough.
- Every line has the same weight. Optionally the main stem (the original recipe's line) is 2px so the eye finds it first.
- No arrows, no shadows, no fills.

## Versions (nodes)
- A 10px circle where a branch ends or splits, with a 44px tap area.
- Stage, drawn quietly:
  - new = hollow ring
  - 1–2 cooks = ring with a partial accent arc
  - ranked = solid accent dot
- Text sits next to the dot: 15px semibold title, 13px grey meta ("New · needs 3 cooks", "★ 4.6 · 5 cooks"). No cards, no borders.

## Two views of the same lines
1. **Branch list (the default on dish pages and on phones).** This view is what makes the branches "easy to access".
   - A vertical stem runs down the left. Each version is a full-width tappable row.
   - A twist's row is indented, and its line curves off the parent's line into it, like a git branch graph made soft.
   - Rows sort by lineage, then by rating.
   - The whole row is the link, and each row has a small "Twist" action on the right.
   - It works for 1 version or 80, reads top to bottom, and needs no hover. It is also the accessible version (a real list), so the separate "List" toggle can go.
2. **Branch map (an overview, for the home hero and the desktop tree page).** The same thin lines grow upward from the original at the bottom, with dots and labels beside them. Use the existing layout code, but draw it with 1.5px strokes only.
   - On hover or focus of a dot, its path from the original turns accent and the rest fades to 30%.
   - Above about 12 versions, label only the top 5 and show the rest on hover.

## Small sizes
- **Home card:** a 40–48px mini branch map: a stem, splits and dots, with accent dots for ranked versions. It should read like a small sprig.
- **Recipe page:** a "lineage" strip, which is the vertical stem from the original down to this version as dots on a line. Each dot links to its version, and a short "what changed" note sits next to the last step.
- **Twist button and icon:** one line splitting into two with a soft curve. This is the one place a hint of leaf is allowed, if anywhere.

## Where a literal tree is still allowed
Only the logo, if Alan wants it, and maybe a one-off empty-state illustration. Nowhere else.

## Overall look (applies to the whole site, to match)
- Lots of white space, hairline dividers (#E6DAC6), and soft or no shadows.
- No offset "notebook" shadows, no 1.5px dark borders, no handwritten Caveat notes.
- Keep the warm paper background, the terracotta accent and a clean sans. Fraunces for page titles is optional; check it still feels "simple and classic" next to the thin lines.

## Review checklist for the next render
Branch list at 390px and desktop for 1, 5 and 25 versions; branch map at 5 and 25; mini at 48px; recipe lineage strip. Every line at most 2px, no tree imagery, and every version reachable with one tap.
