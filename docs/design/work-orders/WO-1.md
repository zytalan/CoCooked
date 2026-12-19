WORK ORDER WO-1 — "Lit branches" signature graphic + motion prototype
Load skill: anthropic-skills:web-motion-3d (motion), anthropic-skills:product-designer (taste check)
Brief: TwistDish recipe site; each dish is a family tree of versions ("twists"). Make the branch graphic
  classy, simple, conceptual AND cool: thin hairline branches whose version tips light up warmly as people
  cook them (ref 1), with cook logs hanging as folded-paper tags on threads (ref 2).
Brand contract: v1 in /mnt/project-files/design/DESIGN.md (copy it exactly; every hex, size, timing).
Deliverable (save to /mnt/project-files/design/deliverables/wo1-lit-branches/):
  1. lit-branches.ts — a data-driven renderer: input TreeVersion[] {id,parentId,title,cooks,score?, tags?:
     {color?:string,label?:string}[]} + options {surface:"day"|"night", width, height, labels:boolean,
     highlightId?, animate:boolean}. Output: an SVG string (inline CSS + CSS keyframes, no JS needed for the
     base animation). Reuse/adapt layout from lib/tree/family-tree.ts (branch claude/project-thread-1yo087,
     repo at /home/user/CoCooked — `git show origin/claude/project-thread-1yo087:lib/tree/family-tree.ts`),
     especially its thin "line" map style, but upgrade the nodes to unlit bead / glowing bulb per contract,
     add hanging paper tags (max 5 visible per version, "+n" after), and a dashed "twist this" ghost sprig.
     Glow = SVG radial gradients + a soft blur filter; must look good on night AND day (on day the glow is
     subtler: warm halo, no white core blowout).
  2. lit-branches.html — standalone demo page (Google Fonts Fraunces + Source Sans 3 load fine) showing:
     a) night hero, tiramisu tree (5 versions; use the real titles from
        /mnt/project-files/design/v2-mockups/gen-v2.ts) with demo cook counts 7/3/2/1/0 and tags,
        animated light-up on load + hover lineage highlight (small JS allowed for hover);
     b) same on day surface; c) the honest "today" state: all 0 cooks (must still look intentional and
        beautiful, an unlit sketch, not broken); d) 25-version stress test (night) — still readable;
     e) mini 48px "sprig" variant for cards (1px strokes, day+night) for dishes with 2+ versions;
     f) prefers-reduced-motion respected (check with emulateMedia).
  3. PNG stills via Playwright (pre-installed; require('playwright'), chromium.launch(); deviceScaleFactor 2):
     night-hero.png, day.png, today-unlit.png, stress-25.png, minis.png, phone-390-night.png, plus a 6-frame
     light-up sequence strip lightup-frames.png.
Inputs: refs /mnt/project-files/design/refs/*.jpg (LOOK at them), contract, v2 mockups PNGs in
  /mnt/project-files/design/v2-mockups/, critiques 06–08 in /mnt/project-files/design-critique/.
Acceptance:
  - Reads instantly as branches (not a literal tree: no bark/leaves/fruit/canopy) and the lit tips feel like
    ref 1: warm, soft, glowing, elegant — not neon, not cartoon.
  - Paper tags read as small folded origami pieces on threads (ref 2), in the five contract colours only,
    tasteful at 10px; they never collide with labels or other branches.
  - Labels ≥13px, AA contrast, never overlapping lines/tags (collision check).
  - Today-unlit state looks deliberate; 25-version tree stays legible.
  - Animation timings = contract; reduced-motion = static final state.
Out of scope: site code, logo, page layouts.
Working rules: scratch work in /home/user/wo1/ (not on the mount). /mnt/project-files is a network mount:
  put a trailing slash on its path, never search the whole folder, re-read a file ~10s after writing it.
  Don't push to git or open PRs.
Return:
  RETURN WO-1
  Files: <paths>
  What it looks like: <3 lines>
  Contract deviations: <none | list with reason>
  Open questions for the director: <list>
