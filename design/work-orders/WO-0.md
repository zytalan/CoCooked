```
WORK ORDER WO-0 — Tokens and contract fixes
Load skill: ui-ux-pro-max
Brief: TwistDish: a recipe site where every dish is a family tree of versions, ranked only by people who cooked them.
For home cooks who tweak recipes (founding cooks first). The design's one job: make the family tree visible at a glance
and the next step obvious: cook a version that needs cooks, or twist one.
Brand contract (v1, copied from DESIGN.md — that file wins if they differ):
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
Deliverable: Edits to app/globals.css and lib/tree/family-tree.ts on this branch:
- add tokens --branch, --track, --on-accent (light and dark values from the contract); map them in @theme
- .btn uses text-on-accent instead of text-white
- renderer output (cleanTreeSvg, miniTreeSvg, lineNodeSvg, BRANCH_LIST_CSS) uses var(--accent), var(--branch), var(--track),
  var(--foreground), var(--muted), var(--background) with today's hex values only as var() fallbacks
- tree text uses var(--font-sans) (Geist) — only after Alan confirms the contract's type line
- run ui-ux-pro-max: python3 scripts/search.py "recipe community warm" --design-system --tokens css, with every contract value fixed;
  use it only to check spacing scale and UX rules, and report any contract value it would change (don't change it)
Inputs: app/globals.css, lib/tree/family-tree.ts, scripts/tree-preview.ts
Acceptance:
1. Every text pair ≥ 4.5:1 and every meaningful graphic ≥ 3:1, light and dark (list the ratios)
2. grep finds no hex colour in renderer output except inside var() fallbacks
3. Tree previews re-rendered in light and dark (prefers-color-scheme) look identical in layout
4. npm test, npm run typecheck and npm run lint pass
Out of scope: Page layouts, new components, motion.
Return: the RETURN block from design-director's HANDOFF.md — files, each acceptance check ✔/✘, contract deviations (none | list), how you looked at the result, open questions, suggested next.
```
