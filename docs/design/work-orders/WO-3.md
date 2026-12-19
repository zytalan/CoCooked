WORK ORDER WO-3 — (first) WO-1b renderer revision, then tokens + page mockups + UX/a11y
Load skill: anthropic-skills:ui-ux-pro-max (tokens, UX + a11y rules), then frontend-design if listed (else
  web-artifacts-builder guidance) for pages; anthropic-skills:web-motion-3d only if you touch motion.
Brief: TwistDish recipe site; each dish is a family tree of versions ("twists"). Concept "Lit branches":
  hairline branches, versions glow as people cook them, cook logs hang as small origami cranes. Classy,
  simple, conceptual, Apple-simple, but cool.
Brand contract: v1 + v1.1 changes in /mnt/project-files/design/DESIGN.md. v1.1 wins where they differ.
STEP A — WO-1b (renderer, ~small): in a copy of
  /mnt/project-files/design/deliverables/wo1-lit-branches/lit-branches.ts (scratch: /home/user/wo1/ has the
  build + shoot scripts), apply v1.1: night glow radii 10/16/22/top 32 + faint second bloom (2x radius,
  .12 opacity); crane size option (default 11px day, 15px night/hero); keep the collision check passing.
  Re-render night-hero.png, stress-25.png, phone-390-night.png and save the revised files back to
  deliverables/wo1-lit-branches/ (keep old PNGs as *-v1.png).
STEP B — tokens: design/deliverables/tokens/tokens.css (CSS custom properties: day + night via
  [data-surface=night] and prefers-color-scheme dark, light/glow, crane colours + tints, type scale,
  spacing, radii, motion durations/easings, reduced-motion) + tokens.md (each token's role, AA ratios).
STEP C — page mockups (static HTML + PNG, deviceScaleFactor 2), save to design/deliverables/wo3-pages/:
  1. Home desktop 1440: night hero band with the lit tiramisu branches (renderer), one-line pitch,
     search + CTA; below it, day paper: country chips + dish grid (photo cards; sprig mini only for 2+
     versions per critique 08; 1 version = text only). Use real dish names/photos from the repo
     (/home/user/CoCooked; world recipes seed + public/ images; see gen-v2.ts for how v2 did it).
  2. Dish page desktop (Tiramisu): header, actions ("Add your own twist" primary, "Compare"), Branches
     section with List | Map toggle. List = the v2 branch list rows (keep: "what changed" note per row,
     12px quarter curves) upgraded so each row's node is an unlit bead / lit bulb (day glow) and cook count
     shows as small cranes (max 3 + n) at the row end. Map view (second mockup) = night panel with the
     renderer. Legend = one line.
  3. Recipe page desktop (Rum tiramisu): lineage strip (compact branch-list rows: parent → this one
     highlighted → "2 twists of this"), "What changed" cards (keep v2), ingredients, cook log list where
     each cook has its crane colour.
  4. Phone 390: home + dish (list view) + a dish "lit" moment when a user logs a cook (show the 3-frame
     state: bead → glowing bulb + crane drops in; describe the micro-interaction timings in a note).
  5. Dark mode: dish page in night surface.
  Logo + icons from design/deliverables/wo2-brand/ (lockup-day.svg / lockup-night.svg, icons/*.svg).
  Fonts: Fraunces + Source Sans 3 from Google Fonts. Show honest data in at least one mockup (all 0 cooks:
  unlit sketch) and a "lit" demo data set in the others (label the demo as such in the file name).
Inputs: v2 mockups /mnt/project-files/design/v2-mockups/ (PNGs + gen-v2.ts), critiques 06–08 in
  /mnt/project-files/design-critique/, refs /mnt/project-files/design/refs/, WO-1 + WO-2 deliverables.
Acceptance:
  - One language: pages, renderer, logo and icons look like one product; the glow is the hero, used only on
    version nodes and in night panels; terracotta only for actions/links.
  - Text ≥13px, AA contrast everywhere (list ratios in tokens.md), targets ≥44px on phone.
  - Branch list stays the primary, tappable structure; map is the showcase.
  - Reduced-motion fallback documented; no placeholder text.
  - You looked at every PNG and fixed what was off.
Out of scope: site code / git pushes / PRs.
Working rules: scratch in /home/user/wo3/. /mnt/project-files is a network mount: trailing slash on its
  path, never search the whole folder, re-read a file ~10s after writing it.
Return:
  RETURN WO-3
  Files: <paths>
  What changed in the renderer (WO-1b): <lines>
  Contract deviations: <none | list>
  Open questions for the director: <list>
