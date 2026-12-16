```
WORK ORDER WO-1 — Branch map + branch list on the tree page
Load skill: frontend-design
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
Deliverable: components/family-tree.tsx: one server component that renders the branch map (cleanTreeSvg) and the branch list
(branchListHtml) from a dish's versions, with props for highlightId, compact and which views to show.
app/d/[slug]/tree/page.tsx uses it: map + list from 768 px up, list only below; ?v=<id> highlights that lineage;
withdrawn versions struck through and muted; "Twist" on each version (the word stays visible on phones, or appears once with the icon).
Inputs: lib/tree/family-tree.ts, lib/lineage.ts, lib/queries.ts (getDishRecipesBrief, getDishBoard), DESIGN.md
Acceptance:
1. Screenshots at 375, 768 and 1440 px, light and dark, for dishes with 1, 5 and 25+ versions (seed or preview data)
2. Every version reachable and actionable by keyboard; focus visible; the map has a text alternative (the list)
3. Node state is also written in words for every version in the list
4. No layout shift when the map loads; e2e test (join → dish → compare → cook log → fork) still passes
Out of scope: Dish, recipe and home pages (WO-2 to WO-4); animation (WO-5); renderer geometry beyond what wiring needs.
Return: the RETURN block from design-director's HANDOFF.md — files, each acceptance check ✔/✘, contract deviations (none | list), how you looked at the result, open questions, suggested next.
```
