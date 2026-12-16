```
WORK ORDER WO-3 — Recipe page: lineage strip and twist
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
Deliverable: app/r/[id]/page.tsx: replace the breadcrumb with a lineage strip (root → … → this version, each a link) beside a mini tree
with this version highlighted; "Twist this version" becomes the clear secondary action after "I cooked it",
and hovering or focusing it shows the ghost bud on the mini tree (static in this WO; WO-5 animates it).
Inputs: components/family-tree.tsx (WO-1), lib/lineage.ts (ancestry), DESIGN.md
Acceptance:
1. Lineage readable on a 375 px phone without horizontal scroll (truncate middle generations to "…" with a way to expand)
2. "Changes from <parent>" line stays next to the lineage
3. Safety warnings keep their place and prominence
Out of scope: Cook mode, cook-log form, safety logic.
Return: the RETURN block from design-director's HANDOFF.md — files, each acceptance check ✔/✘, contract deviations (none | list), how you looked at the result, open questions, suggested next.
```
