# TwistDish: where things stand

Snapshot: Fri Dec 18, 2026, evening (Toronto). Update this file whenever the picture changes.

TwistDish (formerly CoCooked) is a recipe site where every dish grows as a family tree of versions ("twists"), and only people who actually cooked a version can rank it. It is a personal project, not a business.

- Live site: https://twistdish.vercel.app (open sign-up, not promoted to anyone yet)
- Plan: [roadmap v2](product/roadmap.md): finish the site → private trial with 10–20 invited people → public launch
- Product docs: [PRD](product/PRD.md) · [feature spec](stage-1-mvp-spec.md) · [project card](product/project-card.md) · [deploy guide](deploy.md)
- Design docs: [design/](design/README.md)

## 1. Development: where you are

**Roadmap Phase 1 (finish the site): built, except the phone and accessibility pass (item 17) and the redesign.** Target for "ready for testers" was Sun Dec 27.

What's live on `main` (PRs 2–12, all merged):

| Area | Built |
| --- | --- |
| Core loop | 63 dishes (60 world dishes from CN/JP/KR/US/IT/FR + tiramisu, panna cotta, brownies), dish pages ranked by cook logs only ("Needs cooks" under 3 logs), compare, recipe pages with differences line, log a cook (rating, taste tags, photo), twist a version (fork with diff preview), edit, family tree, profiles with lineage credit |
| Finding | Search (works with Chinese names too), pantry search ("what can I make"), preference chips (no alcohol, no raw egg, vegetarian, nut-free, …) |
| Cooking | Cook mode (big steps, timers, servings scaling, screen stays on), grocery list, swaps ("make it vegan / alcohol-free / …" opens an untested twist draft) |
| Posting | Add a recipe from scratch, suggest a dish (admin approves), paste-a-recipe parser, photos (shrunk to WebP, GPS stripped) |
| Community | Q&A and comments, follow cooks, feed, weekly challenges |
| Safety | Allergen/alcohol/meat labels for all world-dish ingredients, report button + admin page (hide, block), posting limits, previews use their own throwaway database |
| Accounts & legal | Separate sign-in / sign-up (email + password, Google), privacy page, terms, download your data, delete your account, CC BY-NC-SA 4.0 licence for recipes |
| Sharing | Link previews, schema.org recipe data, sitemap, 404/error pages, feedback link, Vercel Analytics |
| Ops | Vercel + Supabase (free plans), Gmail SMTP for sign-up emails, daily backup job (not running yet, see below) |

**Open pull requests**

- [PR 14](https://github.com/zytalan/CoCooked/pull/14) "Lit branches" redesign: new tokens, fonts, logo, favicon, share image, home night hero, dish page branch list + map, recipe page "Where it grows". Tests pass (65 unit, 19 e2e). **Not merged**: waiting on your pick of the round-2 branch design (section 3).
- [PR 13](https://github.com/zytalan/CoCooked/pull/13) design-director setup docs plus the old botanical/clean tree renderer. Superseded by PR 14 and by the docs in this folder; safe to close once this archive is merged.
- Branch `claude/project-thread-1yo087`: old tree renderer experiments (also in PR 13). Superseded; can be deleted.

**Settings not done yet (Vercel → twist-dish → Settings → Environment Variables), checked Dec 18**

- `CRON_SECRET` is **not set**, so the daily database backup refuses to run. Add any long random string for Production. This is the most important loose end.
- `ANTHROPIC_API_KEY` is not set (optional). Without it, paste-a-recipe uses the simpler rules parser.
- Optional: switch the sign-up email sender from your personal Gmail to twistdish.app@gmail.com with sender name "TwistDish" (steps in [deploy.md](deploy.md) §1.5).
- Optional: rename the GitHub repo from CoCooked to TwistDish (code and URLs still say "cocooked"/"fork" internally; only the UI says TwistDish/twist).

## 2. Next things to solve (in order)

1. **Pick the round-2 branch design**, then finish and merge PR 14 (section 3 has the details).
2. **Set `CRON_SECRET`** so backups run before any tester posts anything.
3. **Bring the rest of the site into the new design**: profile, compare, cook mode, search, pantry, feed, challenges, forms and admin still use the old layouts (they already pick up the new colours and fonts from PR 14). Fold in roadmap item 17 here: phone pass at 390px, WCAG 2.1 AA check, friendly empty states.
4. **Photos for versions.** Round 2 puts each version's own photo at its branch tip, but versions mostly have no photos yet, and tiramisu has no photo at all. Needs either real cook photos or a decided fallback.
5. **Real content.** Every recipe is still an untested starter. Before testers: cook two recipes from your phone start to finish (cook mode, log with photo, your own twist) and fix what annoys you. That is part of the Phase 1 exit.
6. **Hallway test.** Watch one person who has never seen the site find a dish, log a cook, make a twist and ask a question, without helping. Last item of the Phase 1 exit.
7. **Decisions still open:** who can add new dishes (default today: anyone suggests, you approve); the 10–20 trial testers; whether to run the tiramisu-off tasting (optional, Sat Jan 16).

Roadmap dates after that: private trial Mon Dec 28 → Sun Jan 24 (checkpoint Jan 10), public launch from Mon Feb 1, 2027, only once the trial's exit checklist holds. With the redesign still open, Dec 27 is tight; the checklists decide, not the dates.

Later (after launch, by design): "for you" taste ranking and the pairing lab, because both need real cook logs.

## 3. Design (UI/UX and graphics): where you are

### What you want (your standing wishes, from your messages)

- **Classy, simple, conceptual. Apple-simple.** Clean but not sterile ("not just lines connecting dots").
- **Branches as a concept, not a literal tree.** You rejected the realistic botanical tree (bark, leaves, fruit, roots) as "bold and heavy". Thin, linear, instantly readable as recipe branches, easy to tap.
- **Make it cool.** Inspiration (not to copy literally): a dark twig wall-light with warm bulbs glowing at the tips, and thin bare branches with colourful paper cranes. You kept the **light spots** and dropped the **paper cranes** everywhere ("so unnecessary").
- **Every dish must look like a branch the moment it opens**, even with only 1–3 versions, since most dishes won't have many.
- **Aesthetic and simple, no bold lines.**
- **Bring the dish into the graphic**: dish photos or dish-like elements.
- References are inspiration; the design lead decides the details.

### How the design got here

| Date | Step |
| --- | --- |
| Dec 15 | Audit: the site was all framework defaults (one font, one accent, identical white boxes, the family tree was an indented text list). Three directions offered; you picked **A, "Kitchen notebook"** (Fraunces serif headings, Source Sans 3 body, paper/terracotta/herb/butter palette). v1 mockups made. |
| Dec 16 | You asked for the site to be built around a tree. Realistic botanical tree built → "too bold and heavy" → clean flat tree → you asked for **branches as a concept**: thin lines, branch list + branch map (v2 mockups, new logo). |
| Dec 16 | Design-director team set up. Concept **"Lit branches"**: versions are points of light; an unlit bead warms with each cook and is fully lit at 3 cooks (the ranking threshold); top version glows brightest. Night surface for the hero and map, paper (day) for reading pages. |
| Dec 17 | You approved "build it as shown". Built into PR 14. Paper cranes removed at your request; lights kept. |
| Dec 18 | You said the map still doesn't read as a branch. **Round 2 proposal** made (not built yet). |

### Round 2 proposal (waiting on you)

Board: [design/round2-branches/branches-round2.png](design/round2-branches/branches-round2.png) (generator `gen.cjs`, interactive `board.html`).

- **Always draw a whole branch.** Twigs alternate left and right up the stem like a real twig. Twigs without a version stay faint with a tiny ring bud ("room to grow, twist this"), so a 1-version dish still looks like a full branch.
- **Wood without bold lines.** Strokes taper from 2px at the base to 0.5px at the tip, with small bare spurs.
- **The dish at the tips.** Each version's photo is a small round tip: grey until someone cooks it, then full colour with the warm glow. No photo → just the light.
- **Night and day.** Night for the home hero and map, day (paper) inline on the dish page.

Ruled out on purpose: tinting the glow by dish colour, ingredient icons on the branch, cranes.

Your call: build round 2 into PR 14 as shown, or say what to change first (for example bigger photos, fewer empty twigs).

### The design system so far (brand contract v1.3)

- Colour, day: paper `#FBF6EC`, card `#FFFDF8`, ink `#2B211B`, muted `#6B5D52`, line `#E6DAC6`, branch `#BDAC98`, accent `#B4532A`, link `#8F3E1D`, herb `#4E6B3A`, butter `#F2C14E`.
- Colour, night: `#14100C` surface, ink `#F4EDE2`, branch `#5C4B3E`, accent `#E07A4F`.
- Light (glow only, never text or buttons): core `#FFF3D6`, bulb `#FFD27A`, halo `#F2B84B`.
- Type: Fraunces 600 headings, Source Sans 3 body, nothing under 13px.
- Logo: ink rounded-square icon with a paper stem and curved arm ending in a lit bulb; wordmark "TwistDish" in Fraunces.
- Motion: light travels root → tips on load; hovering a version brightens its line back to the root; top tip twinkles slowly; everything off with reduced motion.
- Full contract and decision log: [design/DESIGN.md](design/DESIGN.md). Tokens: [design/deliverables/tokens/](design/deliverables/tokens/).

### Design work still ahead

1. Round 2 decision → update PR 14 → merge.
2. Remaining pages in the new design (see section 2, item 3).
3. Full WCAG 2.1 AA audit and 390px phone pass on the built pages.
4. Version photos / fallback art (see section 2, item 4).
5. Empty states and the "lit" moment polished across the site.
