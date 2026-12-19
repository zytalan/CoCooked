# TwistDish — DESIGN.md

Owner: design director (Claude). Product: TwistDish (repo github.com/zytalan/CoCooked), a recipe site where every dish grows as a family tree of "twists" (versions forked from other versions). Live: https://twistdish.vercel.app

History: audit + plan doc https://claude.ai/artifact/TR5SyjwN8fGmWqcGqQNx1m · v1 + v2 mockups canvas https://claude.ai/artifact/M8RacrC243ffSzZDvtC37B · critiques /mnt/project-files/design-critique/01–08 · branch renderer lib/tree/family-tree.ts on branch claude/project-thread-1yo087.

## Design brief (2026-12-16)

```
🎬 DESIGN BRIEF — TwistDish
For: home cooks who like to tweak recipes and see where a dish came from.
The design's one job: make "every recipe is a branch" feel beautiful and alive at a glance:
  classy, simple, conceptual, and cool enough that people want to light up a branch.
Deliverables: signature "lit branches" graphic + motion, logo refresh + icons + OG image,
  hanging paper-tag motif, tokens (day + night), page mockups (home, dish, recipe, phone).
Exists already: v2 thin-branch mockups (/mnt/project-files/design/v2-mockups/), tokens in memory,
  renderer lib/tree/family-tree.ts (branch 1yo087), refs in /mnt/project-files/design/refs/.
Constraints: Next.js 16 + Tailwind 4 site; Google Fonts (Fraunces, Source Sans 3); English;
  WCAG 2.1 AA; text never under 13px; works on a 390px phone; prefers-reduced-motion respected.
Assumptions: the v2 thin-branch structure (branch list + branch map) stays; "cool" is added as
  light and hanging paper, not as more drawing. Site code waits for Alan's OK on this round.
```

Alan's standing wishes: classy, simple, conceptual (Apple-simple). Branches as a concept, not a literal tree: thin, linear, instantly readable, easy to tap. Make it cool like ref 1 (thin dark twig wall-light, warm bulbs glowing at the tips) and ref 2 (thin bare branches with colourful origami cranes hanging on threads).

## The concept: "Lit branches"

- A dish is a branch system drawn in hairlines. Each version is a point on it.
- **Cooking lights it.** A version with no cooks is an unlit bead. Each cook warms it; at 3 cooks (the ranking threshold) it is fully lit. The best-rated version glows brightest. So a dish that people actually cook literally lights up, and an empty one is a quiet sketch waiting to be lit.
- **Cooks hang on it.** Each cook log hangs from its version as a small folded-paper tag on a thread (the origami cranes, abstracted to a two-facet fold). Many tags = a well-cooked version. Tapping a tag shows that cook's note/photo.
- **Twist this** = a short dashed sprig with an unlit ghost bead: "grow your own branch here".
- Day (paper) for reading pages; **Night** surface for showcase moments (home hero, map view, OG image, dark mode), where the glow sings.

## Brand contract (v1, 2026-12-16)

```
Feeling: a quiet sketch of branches that lights up warmly as people cook. Calm, crafted, a little magic.
Colour (day):  paper #FBF6EC · card #FFFDF8 · paper-deep #F3EADA · ink #2B211B · muted #6B5D52
               line #E6DAC6 · branch #BDAC98 · accent (actions) #B4532A · link #8F3E1D
               herb #4E6B3A · butter #F2C14E
Colour (night): night #14100C · night-raised #1E1813 · night-line #3A2F27 · branch-night #5C4B3E
               night-ink #F4EDE2 · night-muted #B9AC9C (both AA on #14100C) · accent-night #E07A4F
Light (the glow, never used for text or UI chrome):
               core #FFF3D6 · bulb #FFD27A · halo #F2B84B (radial, 0.55 → 0 opacity)
               unlit bead: day = 1.5px ring #BDAC98 fill paper; night = 1.5px ring #5C4B3E fill night
               glow radius: 0 cooks 0 · 1 cook 6px · 2 cooks 10px · 3+ cooks 14px · top-ranked 20px + slow twinkle
Paper tags (hanging cooks): terracotta #C8643A · herb #6E8B57 · butter #E9B949 · sky #7C9BB5 · rose #D49A93
               two-facet fold (lighter top facet, darker bottom facet), 8–12px, on a 0.75px thread 8–18px long
Type: Fraunces 600 (headings, opsz auto) / Source Sans 3 400·600 (body, UI). Min 13px. No script/hand fonts.
Branch geometry: 1.5px round-cap strokes (1px on minis); soft quarter-curve splits (radius 10–14px);
               no bark, leaves, fruit, canopy, outlines or texture.
Logo: ink rounded-square app icon (rx 27%) with paper stem + curved arm; the arm tip is a LIT bulb
               (core + halo). Wordmark Fraunces 600 "TwistDish". Paths: design/deliverables/brand/ (WO-2).
               Min mark 16px; clear space = 25% of mark.
Motion: light-up on enter = light travels root→tips along branches (stroke-dashoffset), tips switch on in
               family order, 60ms stagger, 900ms total, ease cubic-bezier(.2,.7,.2,1).
               Hover/focus a version = its lineage path from root brightens (200ms ease-out).
               Tags sway ±2° on a 6s ease-in-out loop, de-phased. Top tip twinkles: opacity .85↔1, 3.2s.
               Nothing else moves. Never: bouncing, spinning, particles, parallax on text.
               reduced-motion: no light-travel, no sway, no twinkle; final lit state shown statically.
Voice: warm, plain, brief. Do: "Cook it to light it up." Don't: hype ("🔥 trending!").
Tokens: design/deliverables/tokens/tokens.css (WO-3)
Never: (1) literal botanical drawing (bark/leaves/fruit); (2) glow on text, buttons or more than one glow
               colour (no neon, no rainbow lights); (3) a tag colour outside the five paper colours.
```

## Contract v1.1 changes (2026-12-17, director review of WO-1/WO-2)
- Hanging cooks = **origami cranes** (WO-1 shape: lighter wing facet, darker body facet), not diamond tags. Day/UI size 10–12px; night hero, map and OG 14–16px. Hung along the branch that leads to the version (WO-1 layout), max 5 then "+n".
- Night glow is bigger, so it reads like ref 1: radius 1 cook 10 · 2 cooks 16 · 3+ 22 · top-ranked 32 (+ twinkle), with a faint second bloom at 2x radius, 0.12 opacity. Day radii unchanged (subtle on paper).
- Logo: mark A "One lit twist" approved by director (Alan has final say). Brand files live in design/deliverables/wo2-brand/. Site header uses the outlined lockup SVG.
- Tag top-facet tints are tokens: #D99375 · #9AAE89 · #F0CE80 · #A3B9CB · #E1B8B3.
- Lineage hover colour = accent / accent-night (light is never UI chrome).

## Design board

| WO | Deliverable | Specialist | Depends on | Status | Next |
|---|---|---|---|---|---|
| WO-1 | Lit branches: signature graphic + motion prototype | web-motion-3d + product-designer | contract v1 | shipped (WO-1b done in WO-3) | — |
| WO-2 | Logo refresh, icons, paper-tag motif, OG image | logo-design + canvas-design | contract v1 | shipped (WO-2b) | — |
| WO-3 | Tokens + page mockups (home, dish, recipe, phone) + UX/a11y | ui-ux-pro-max + frontend-design | WO-1b, WO-2 | shipped | — |
| WO-4 | Review: critique + a11y + cut pass | design-critique, accessibility-review, steve-jobs-taste | WO-1..3 | director review done 2026-12-17 (contrast, 13px, 44px checks run by WO-3) | full critique + WCAG audit on the built pages (WO-5) |
| WO-5 | Build into the site (tokens PR, then pages) | frontend | Alan's OK | built in PR 14 (2026-12-17), waiting on Alan's review + merge | full WCAG audit on the preview |

## Decision log
- 2026-12-16: Alan asked for a design-director-led team; direction = v2 thin branches + "cool" from refs (glowing tips, hanging paper). Director named it "Lit branches": cooks light a version, cook logs hang as paper tags.
- 2026-12-17: Director review of WO-3: ship to Alan. Known gaps: no tiramisu photo (night render used as card image); phone map too narrow for cranes (list is the phone view); derived tokens added by WO-3 listed in deliverables/tokens/tokens.md; OG cranes 24px (v1.1 said 14–16, accepted). Open for Alan: night-first home, logo A vs B.
- 2026-12-17 (Alan, 10:55 PM Toronto): refs are inspiration, not literal; director decides. Decision (contract v1.2): every version = a spot of light at its tip (the constant). Cranes are a rare accent: only in the map view and home hero, only on cooked versions. List rows and cards show cook counts as text, no cranes. Hover/tap a light in the map shows that version's dish photo.
- 2026-12-17 12:20 PM Toronto (Alan): keep the light spots, remove paper cranes everywhere ("so unnecessary"). Contract v1.3: no cranes in the product; renderer option cranes defaults off.
- 2026-12-18 6:56 PM Toronto (Alan): the map still doesn't read as a branch; most dishes have few versions, so every dish page must look like a branch on open; aesthetic, simple, no bold lines; wants dish photos or dish-like elements. Director round 2 (proposal, not yet approved): always draw a whole sprig with alternate side twigs (empty ones = faint "room to grow" twigs with tiny ring buds), tapered hairline wood 2px→0.5px with bare spurs, versions' own dish photos as round tips (grey until cooked, full colour + glow when cooked; plain light when no photo); night for hero/map, day (paper) inline on the dish page. Board + generator: design/round2-branches/ (branches-round2.png, gen.cjs).
