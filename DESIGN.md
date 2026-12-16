# Design language — TwistDish

The design source of truth for the website. Run by the **design-director** skill: it holds this file, writes the work orders in `design/work-orders/`, reviews every result against the brand contract below, and keeps the design board current. Alan decides; every line here can change with his OK.

Logo and app screens are deferred. This round is the website's UI/UX, built around the family tree.

## Brief (2026-12-16)

```
🎬 DESIGN BRIEF — TwistDish website
For: home cooks who already tweak recipes, starting with the founding cooks group.
The design's one job: make "every dish is a family tree of versions people actually cooked" visible at a glance,
  and make the next step obvious: cook a version that needs cooks, or twist one.
Deliverables: branch map + branch list on the tree page; the tree brought onto the dish page, recipe page and home cards;
  motion for the tree; all at 375, 768, 1024 and 1440 px, light and dark.
Exists already: Next.js 16 + Tailwind 4 app; colour tokens in app/globals.css; Geist font; tree renderer
  lib/tree/family-tree.ts (clean flat style + branch list, preview only, branch claude/project-thread-1yo087).
Constraints: English UI; phone first; WCAG AA; Stage 1 scope (docs/stage-1-mvp-spec.md); no logo work yet.
Assumptions: the wordmark stays the text "TwistDish" with "Twist" in the accent colour until the logo round.
```

## Direction (chosen by Alan, 2026-12-16)

Feeling: clean and simple, but still a tree. A calm, warm kitchen notebook, not a botanical illustration.

- The **branch map** is a thin conceptual tree: root at the base, one line per twist, a node per version. It's the overview and the "wow".
- The **branch list** is the navigator: the same tree as an indented list with connectors. It's the default on phones and inside the dish page.
- **Signature moment:** the ghost twist bud. Hovering or focusing "Twist" on any version shows a faint new bud where your version would grow.

## Brand contract (v1 draft, 2026-12-16; locks when Alan confirms the type line)

```
Feeling: clean and simple, but still a tree — warm, honest, practical.
Colour (light / dark):
  background #fbf8f3 / #1a1714 · surface #ffffff / #231f1b · foreground #2a2420 / #f1ebe4
  muted #6f655c / #a99f95 (text, 5.4:1 / 6.9:1) · line #e7dfd4 / #3a332d (decorative borders only)
  accent #b4532a / #e08a5f · on-accent #ffffff / #1a1714 (4.99:1 / 6.77:1)   ← dark buttons fixed (white was 2.63:1)
  accent-soft #f6e6dc / #3a2a20 · good #3f7a4a / #7fbf8a · warn-bg #fff4dc / #3a2f17 · warn-fg #7a5410 / #f0cf87
  branch #9c8a76 / #7a6c5f (tree lines and hollow nodes, 3.14:1 / 3.52:1)   ← new; the old #BDAC98 was 2.05:1
  track #e6dac6 / #2e2823 (progress-ring track, decorative)
Type: Geist (site font) for everything, the tree included · weights 400 and 600 · no second family.
  OPEN: the renderer was drawn with Source Sans 3. Director's recommendation: keep Geist everywhere.
Logo: none yet · wordmark "TwistDish", "Twist" in accent, 600 weight.
Tree grammar: root at the base · hollow ring = new, 0 cooks · progress ring = k of 3 cooks · solid accent dot = ranked
  · accent line = highlighted lineage · withdrawn = struck through, muted · every state also said in words.
Motion: hover/focus 150 ms · UI transitions 200–250 ms · tree reveal once per page view ≤ 600 ms, branches grow root-out
  · easing cubic-bezier(.2,.8,.2,1) · never moves: ranking order, text, the trunk after reveal
  · reduced motion: no reveal, no ghost-bud animation; final state drawn at once.
Voice: plain, warm, credit-giving · do: say who cooked it and what changed · don't: hype, or anything that suggests AI-made recipes.
Tokens: app/globals.css (:root and dark) — the renderer reads them through CSS variables, never its own hex values.
Never: hex values in components or SVG output · colour as the only signal of a version's state · stock food clip-art or emoji as icons.
```

## Design board

| WO | Deliverable | Specialist | Depends on | Status | Next |
|---|---|---|---|---|---|
| WO-0 | Tokens and contract fixes (dark buttons, branch colour, tree reads CSS variables, Geist in tree) | ui-ux-pro-max | contract lock | queued | Alan confirms type line |
| WO-1 | Branch map + branch list on the tree page, as one reusable component | frontend-design | WO-0 | queued | — |
| WO-2 | Tree on the dish page: branch overview, node glyph on ranked cards | frontend-design | WO-1 | queued | — |
| WO-3 | Recipe page: lineage strip and "Twist this version" with the ghost bud | frontend-design | WO-1 | queued | — |
| WO-4 | Home dish cards: mini tree + versions and cooks | frontend-design | WO-1 | queued | — |
| WO-5 | Tree motion: reveal, ghost bud, reduced-motion fallback | web-motion-3d | WO-1 | queued | — |
| QA | Director's review → design-critique → accessibility-review; steve-jobs-taste before launch | director | WO-1…5 | queued | — |

Order: WO-0 → WO-1 → WO-2, WO-3, WO-4 in parallel (separate page files; sub-agents where available) → WO-5 → QA.

## Director's review of the current state (2026-12-16)

Looked at: tree previews from `scripts/tree-preview.ts` (5, 25 and 80 versions; desk and 390 px), the branch list, and the live dish, tree, recipe and home pages on a local dev server. (Screenshots used a fallback serif because Geist can't download in that sandbox; the deployed site uses Geist.)

Working, protect this: the thin map reads as a tree without decoration; the three node states are a good, small grammar; the branch list is clean, scannable and already phone-ready with 44 px targets.

- 🔴 **The tree is invisible where people land.** The renderer is preview-only; `/d/[slug]/tree` is still a plain nested list and the dish page only links to it. The product's one idea doesn't show on home, dish or recipe pages. → WO-1 to WO-4.
- 🔴 **New versions are the hardest to see.** Hollow rings and branch lines are #BDAC98 on #FBF6EC, 2.05:1; meaningful graphics need 3:1. → `branch` token, WO-0.
- 🔴 **No dark mode in the tree.** The site switches to dark with the system setting; the renderer hard-codes light hex values (`CLEAN`, `LINE`, `BRANCH_LIST_CSS`), so it would sit on the page as a light block. → read CSS variables, WO-0.
- 🟠 **Dark-mode buttons fail contrast**: white on #e08a5f is 2.63:1. → `on-accent` token, WO-0.
- 🟠 **Two type systems.** The renderer expects Source Sans 3 (`--font-source-sans`, never loaded by the app); the site uses Geist. On the site the tree would fall back to system-ui. → contract type line (open).
- 🟡 **Big dishes become a broom.** At 25+ versions most limbs leave the trunk base side by side and only a handful of nodes are named. Keep the map as the overview with the highlighted lineage, and let the list do the reading.
- 🟡 **"Twist" is icon-only on phones**: the fork glyph alone won't mean much to a new cook. Keep the word, or show it once per session.
- 🟡 **The ranked list and the tree speak different languages.** The same versions appear as cards with stars on the dish page and as nodes in the tree. Putting the node glyph on each card makes them one system.

## Decisions

- 2026-12-16 · Clean flat style over the botanical drawing · Alan: "clean and simple, but still a tree".
- 2026-12-16 · Thin conceptual branch map + branch list; the list is the default on phones · Alan's direction.
- 2026-12-16 · Logo and app screens deferred · Alan.

## Ideas parked for later

- The logo round can borrow the tree grammar (a node and a twist), once the site's language is settled.
