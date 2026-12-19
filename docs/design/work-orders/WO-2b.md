WORK ORDER WO-2b — revise OG image + tag motif to cranes (contract v1.1)
Load skill: anthropic-skills:canvas-design
Notes from the director review:
  1. Hanging cooks are now origami CRANES (the shape drawn by WO-1 in
     /mnt/project-files/design/deliverables/wo1-lit-branches/lit-branches.ts, function that draws the crane:
     lighter wing facet, darker body facet), not diamond tags. Redraw tag.svg / tags/*.svg / tags-hanging-*.svg
     / tags.png as cranes (keep file names, add crane-*.svg aliases). Keep the five colours + tints.
  2. OG image: keep the composition (it's good), swap diamonds for cranes at ~2x UI size, hung along the
     branch that leads to each lit version (WO-1 layout), and use the v1.1 night glow (bigger bloom, faint
     second bloom at 2x radius, .12 opacity) so it feels like ref 1. Keep text outlined.
  3. Brand sheet: update the tag row to cranes, the light swatch to v1.1, mark A labelled "recommended".
  4. Light icon: redraw so it can't read as a radio button (e.g. bulb dot with 3 short rays, or bulb hanging
     on a short twig).
Brand contract: v1 + v1.1 in /mnt/project-files/design/DESIGN.md.
Deliverable: overwrite in /mnt/project-files/design/deliverables/wo2-brand/ (keep previous PNGs as *-v1.png).
  Sources in /home/user/wo2/ (src copy also in deliverables/wo2-brand/src/).
Acceptance: cranes read as origami cranes at 12px and in the OG image; OG glow feels warm and alive, not
  neon; nothing else changes.
Working rules: /mnt/project-files is a network mount: trailing slash on its path, never search the whole
  folder, re-read a file ~10s after writing it. No git pushes or PRs.
Return:
  RETURN WO-2b
  Files: <paths>
  Contract deviations: <none | list>
  Open questions: <list>
