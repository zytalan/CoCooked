WORK ORDER WO-2 — Logo refresh, icon set, paper-tag motif, OG image
Load skill: anthropic-skills:logo-design (mark), anthropic-skills:canvas-design (graphics)
Brief: TwistDish recipe site; each dish is a family tree of versions ("twists"). New signature idea
  "Lit branches": hairline branches whose version tips glow warmly when cooked (ref 1), with cook logs
  hanging as small folded-paper tags (ref 2). Identity must be classy, simple, conceptual (Apple-simple).
Brand contract: v1 in /mnt/project-files/design/DESIGN.md (copy it exactly).
Current mark (in /mnt/project-files/design/v2-mockups/gen-v2.ts, LOGO_MARK): 28x28 ink rounded square,
  paper stem M10.5 23.5V5 + arm M10.5 18.5c0-4.5 8-4 8-9.5, terracotta dot at (19,7.2). Critique 08 said it
  read like a letter "r" at 24px; the fix (arm sweeps further) was applied. Now: the arm tip becomes a LIT
  bulb (core + soft halo), same family as the site glow.
Deliverable (save to /mnt/project-files/design/deliverables/wo2-brand/):
  1. Mark: 2–3 small variations of the lit-tip mark (e.g. one arm vs two arms; halo size), one recommended.
     SVGs: mark.svg (app icon), mark-mono.svg (single colour, no glow), wordmark lockup lockup-day.svg and
     lockup-night.svg (Fraunces 600 converted to outlines if feasible via opentype/fonttools; otherwise
     <text> with font + a note). favicon.svg + favicon-16.png, -32.png, apple-touch-icon-180.png,
     icon-512.png. A test sheet logo-sizes.png showing 16/24/32/48/128 px on day + night.
  2. Icon set (SVG, 24px grid, 1.5px stroke, round caps, currentColor): twist (fork), cook (pan or flame-free
     pot), light (bulb-dot with halo), tag (folded paper tag), compare, search, clock, map, list. Sheet
     icons.png.
  3. Paper-tag motif: tag.svg in the five contract colours (two-facet fold, lighter top facet), at 10/12/16px,
     plus a "hanging" composition sample (thread + tag). Sheet tags.png. Must feel like origami, minimal.
  4. OG/social image og-1200x630.png (+ .svg/.html source): night surface, lit tiramisu branches with a few
     hanging tags, wordmark, line "Every recipe is a branch. Cook one to light it up." Classy, lots of air.
  5. A one-page brand sheet brand-sheet.png: mark, lockups, palette (day/night/light/tags), type, do/don't.
Inputs: refs /mnt/project-files/design/refs/*.jpg (LOOK at them), contract, v2 logo
  /mnt/project-files/design/v2-mockups/logo.png, critique 08 in /mnt/project-files/design-critique/.
  Render PNGs with Playwright (pre-installed: require('playwright'); chromium.launch(); deviceScaleFactor 2
  for sheets; exact pixel size for icons/favicons with deviceScaleFactor 1) or sharp
  (repo /home/user/CoCooked has sharp in node_modules if installed; else `npm i sharp` in your scratch dir).
Acceptance:
  - Mark reads as a branch with a glowing tip (not a letter) at 16px and 24px; works mono.
  - Glow on the mark is subtle and premium, same colours as the site glow; no neon.
  - Icons are one consistent family; tags are clearly folded paper in exactly the five colours.
  - OG image text ≥ 40px tall equivalent, AA contrast, calm composition.
Out of scope: page layouts, site code.
Working rules: scratch in /home/user/wo2/ (not on the mount). /mnt/project-files is a network mount: put a
  trailing slash on its path, never search the whole folder, re-read a file ~10s after writing it.
  Don't push to git or open PRs.
Return:
  RETURN WO-2
  Files: <paths>
  Recommended mark + why: <2 lines>
  Contract deviations: <none | list with reason>
  Open questions for the director: <list>
