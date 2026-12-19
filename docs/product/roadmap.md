# CoCooked: roadmap and starter kit

Version 2 · Dec 5, 2026 · @Alan · Replaces the Dec 3 roadmap, which is kept at `archive/roadmap-v1-2026-12-03.md`.

## Bottom line

The site gets finished before anyone outside is asked to use it. The new order is: finish the site, let a small group of people you invite use it for real, then promote it publicly. Nothing is posted publicly until the private trial shows that people can use the site without help.

This replaces the old Stage 0, which tested the idea with a spreadsheet, interviews and a blind tasting before any code. The founding cook round becomes the private trial, run on the live site. The interview questions become trial feedback, and the tiramisu-off becomes an optional trial event.

| Phase | What happens | Target |
| --- | --- | --- |
| 1. Finish the site | 18 build items, the safety ones first | Dec 7 – Sun Dec 27 |
| 2. Private trial | 10–20 people you invite cook from the site and tell you what breaks | Mon Dec 28 – Sun Jan 24 |
| 3. Public launch | Share it in your own networks and 2–3 cooking communities | From Mon Feb 1, 2027 |
| 4. Grow | Substitutions, taste ranking, pairing lab, community features | After launch |

The checklists below decide when each phase ends, not the dates.

The trade-off, said once: until the trial, only you will have cooked from the site, so the trial is where you find out whether people cook and log. It runs on the finished site before the public sees anything, so a weak spot costs a fix rather than a first impression.

## The idea (unchanged)

"GitHub for recipes" plus taste-aware search: every dish is a family tree of versions, anyone can make their own version, and **only people who actually cooked a version get to rank it**. That last part is the real product. AI can generate a thousand tiramisus but cannot tell you which three are good; a set of cooked-and-rated versions with structured differences can.

Core loop: **find** a dish by name or by what's in your kitchen → **compare** versions → **cook** one → **log** it (rating, taste tags, photo, what you changed) → **make your version** → your version joins the tree and competes.

| Feature you named | Where it stands |
| --- | --- |
| Anyone creates recipes | Built as "make your version" (fork) and edit; adding a recipe from scratch is Phase 1 |
| Search by ingredients you have | Phase 1 (pantry search) |
| Many versions per dish, ranked by people who cooked them | Built; preference chips in Phase 1, a "for you" sort after launch |
| Substitution suggestions | After launch (Phase 4), unless you choose to build them first |
| Comments and interaction | Phase 1 |
| Forking and modifying | Built, with a differences line and a family tree |
| Food and flavour pairing tools | After launch (Phase 4) |

## Where the site is today (Dec 5)

The site is live at https://co-cooked.vercel.app. Anyone can browse and sign up, but nobody has been told about it.

Built so far:

- 63 dishes: 60 home-cooking classics from China, Japan, Korea, the USA, Italy and France, plus tiramisu, panna cotta and brownies, with a country filter.
- Dish pages that rank versions by cook logs, with a "Needs cooks" list for versions too new to rank.
- Compare top versions side by side.
- Recipe pages with the differences line, safety labels and the licence.
- Log a cook, with a rating and taste tags.
- Make your version (a fork with a diff preview), and edit your own.
- Family tree, and profiles with lineage credit.
- Sign-up and sign-in by email and password or Google. Gmail sends the emails.

Gaps found while checking, all fixed in Phase 1:

- Every recipe is an untested starter written by Claude or seeded under your name.
- Most world-dish ingredients aren't in the ingredient table, so their safety labels are missing. Kung Pao chicken shows no peanut, soy or alcohol warning.
- The taste tags are dessert words ("boozier", "less sweet").
- Preview builds of pull requests run migrations and seed data against the live database.

## Phase 1: Finish the site

Target: ready for testers by Sun Dec 27.

"Finished" means a stranger can find a dish, cook it from their phone, log it with a photo, make their own version, ask a question and share a link, and nothing anyone posts can hurt someone.

Build roughly in this order. Group 1a protects real people and their data, so it goes first. S means about one thread of work, M two or three, L more.

### 1a. Safe for other people

| # | Build | Why | Size |
| --- | --- | --- | --- |
| 1 | Give pull-request previews their own database | A preview build runs migrations and seed data against the live database today; one bad branch could damage testers' data | S |
| 2 | Add the world dishes' ingredients to the ingredient table (allergen, alcohol and meat flags) and match every starter recipe | Safety labels, the differences line and pantry search only work on matched ingredients | M |
| 3 | Settle D1 (licence), then add privacy and terms pages, a licence line when publishing, and "delete my account" | Testers will post recipes and photos and need to know what happens to them | S |
| 4 | Report button, plus an admin page to hide posts and block accounts | Sign-up is open, so anyone can post | M |
| 5 | Limits against abuse: posting rate limits, photo size and type checks | Same reason | S |
| 6 | Weekly database backup kept somewhere private, not in the public repo | Supabase's free plan has no automatic backups | S |

### 1b. The core loop, complete

| # | Build | Why | Size |
| --- | --- | --- | --- |
| 7 | Search by dish and recipe name | With 63 dishes, scrolling stops working | S |
| 8 | Pantry search: type what you have, see versions missing 0, 1 or 2 ingredients | One of your six original features, and the everyday way in (needs #2) | M |
| 9 | Preference chips on dish pages: no alcohol, no raw egg, vegetarian, nut-free | People disagree on the best version; chips let each person see their own best | S |
| 10 | Add a recipe from scratch (a new version without forking), and suggest a new dish for you to approve | Family recipes don't start as forks, and only you can add dishes today | M |
| 11 | Photos on cook logs and recipes, shrunk on the phone before upload | A cook log with a photo is the proof people trust; the free plan stores 1 GB | M |
| 12 | Taste tags that fit the dish (saltier, spicier, crispier for savoury food) | Today's tags are dessert words | S |
| 13 | Comments and questions on recipes and dishes, marked when the writer cooked that version | Where tweaks and help live | M |
| 14 | Cook mode: one step at a time, large text, screen stays on, ingredient checklist, servings scaling | People cook from a phone on the counter | M |
| 15 | Home page shows recent cooks and new versions | Makes the site look alive and shows the loop at work | S |

### 1c. Ready to share

| # | Build | Why | Size |
| --- | --- | --- | --- |
| 16 | Link previews (photo, title and differences line when a version is pasted in a chat), recipe data for search engines, a sitemap | Every shared link should look good; sharing is how the site spreads | S |
| 17 | Phone and accessibility pass, friendly error and empty pages | Most visits will be on phones | M |
| 18 | Page-view analytics (Vercel Web Analytics, free up to 50,000 events a month) and a feedback link on every page | To see what testers do and hear what confuses them | S |

### Exit: ready for testers

- Items 1–18 are live and their tests pass.
- You have cooked two recipes from the site on your phone, start to finish (cook mode, a log with a photo, your own version), and fixed what annoyed you.
- One person who has never seen the site does the core tasks while you watch without helping: find a dish, log a cook, make a version, ask a question.
- No known bug loses data, breaks sign-up or shows a wrong safety label.

## Phase 2: Private trial

Target: Mon Dec 28 to Sun Jan 24, with a checkpoint on Sun Jan 10. Holiday cooking helps.

Invite 10–20 people yourself: friends, family, one group chat. Don't post publicly. Sign-up stays open, but nobody hears about the site except through you.

Ask testers to:

1. Sign up, cook one version someone else wrote, and log it with a photo.
2. Make their own version of a dish they already cook.
3. Ask or answer one question.
4. Tell you what confused them, through the feedback link or the group chat.

Optional: run the tiramisu-off. Testers bake versions from the site over the holidays, and you hold the blind tasting on Sat Jan 16 using the one-page plan in the Stage 0 Drive folder.

Release fixes every week of the trial. At the end, ask everyone three questions: what did you try to do and couldn't; would you use the site for the next dish you cook; would you send it to a friend, and to whom?

### Exit: ready for the public

All of these must hold:

- At least 10 testers signed up, and at least 5 cooked a version they didn't write and logged it.
- At least 5 testers did each core task without help: find a dish, cook and log, make a version, comment.
- At least 3 testers logged a second cook without being asked.
- No open bug loses data, breaks sign-up or shows a wrong safety label.
- The 10 most-viewed dishes each have at least one real cook log, or say plainly that they're untested.

If people sign up and browse but don't cook and log, the core loop is what's failing. Change the cook-log step and run two more weeks before launching. If the trial just needs more time, extend it rather than launching on the date.

## Phase 3: Public launch

Target: from Mon Feb 1, 2027, once Phase 2's exit holds.

- **Before launch:** clear the trial's fix list, plan to check reports every day for the first two weeks, and check email capacity. Gmail sends about 500 emails a day, which is enough for a small launch.
- **Where:** your own networks first, then two or three cooking communities that allow sharing your own project. Read each one's rules first. Share one specific version and its story, not the homepage.
- **Keep it busy by hand:** run a weekly theme for the first month ("make your version of tiramisu week"), and answer every question within a day.
- **Watch for six weeks.** These are signals, not gates: cook logs per week (the number that matters most), the share of people who sign up and then log or post (aim for 20% or more; most sites sit near 1%), people still active after 30 days, and reports per week.

## Phase 4 and after: grow the site

What launch users do sets the order.

- **Substitutions (4–6 weeks):**
  - A curated table of about 200 swaps with ratio, role and safety notes (Marsala → rum, brandy or coffee liqueur; mascarpone → cream cheese plus cream; raw yolks → pasteurized eggs).
  - AI suggestions grounded in that table, with safety notes.
  - One click on "make it alcohol-free / vegan / gluten-free" creates a draft version marked untested.
  - Pantry search counts known substitutes as "have".
- **Taste ranking (4 weeks):**
  - A taste profile built from each cook's logs, and a "For you" sort.
  - "People like you preferred…", and an AI summary of comments ("most cooks cut sugar by about 20%").
  - It needs a few hundred cook logs to mean anything, so it can't be finished before launch.
- **Pairing lab (6 weeks):**
  - Pick 2–3 ingredients and get a score from recipe co-occurrence and shared flavour compounds, with plain-language reasons.
  - Cooked experiments update the score.
  - Present it as play, not science.
  - Credit FlavorDB2 and check its share-alike terms (CC BY-NC-SA 3.0) before showing its data.
- **Community:**
  - Follows and a feed, and challenge pages.
  - Dish keepers and moderators.
  - Group kitchens for families and clubs.
  - Local tasting events.
- **Posting help:**
  - Paste a recipe and let AI structure it (you confirm every line).
  - Import a recipe card from a photo.
  - Cooklang export.
- **App-like:**
  - Installable app with offline cook mode.
  - Grocery list from missing ingredients.

## Decisions you need to make

| When | Decision |
| --- | --- |
| Decided Dec 5 | How much gets built before testers: the core site in this plan. Substitutions, taste ranking and the pairing lab come after launch |
| Before Phase 1 item 3 | D1 licence: CC BY-SA 4.0 (most open) or CC BY-NC-SA 4.0 (stops companies reusing the recipes) |
| During Phase 1 | Whether other people can suggest new dishes for you to approve, or only you add dishes |
| Before the trial | Who the 10–20 testers are, and whether to run the tiramisu-off |
| End of the trial | Launch, or extend the trial |

## Community is the product

Recipes are a commodity. The community of cooks who test, tweak and credit each other is what nobody can copy, so treat the site as a place people belong to, not a database they search. The community starts with the private trial's testers, not after launch.

| Mechanism | What people do | Why it keeps them |
| --- | --- | --- |
| Dish kitchens | Each dish has its own space: version tree, discussion, top cooks, volunteer "keepers" | Belonging to a small group around a dish you love |
| Lineage credit | Every version credits its ancestors: "your version inspired 12 versions and 40 cooks" | Recognition for real influence, not likes |
| Reputation from cooks | Status comes from other people cooking and rating your recipes | Rewards quality, resists spam and AI filler |
| Cook-alongs and challenges | A weekly theme ("alcohol-free tiramisu week"); everyone posts a cook log photo | A reason to come back every week |
| Group kitchens | Private groups for a family, club or campus | Strong emotional hook and invite loop |
| Recipe Q&A | "My mascarpone split", answered by people who cooked that version | Help you can't get from a static page |
| Taste twins | Follow cooks whose ratings match yours | Personal feed, social discovery |
| Offline tastings | Blind tasting meetups that log results on the site | Real-world bonds feed online activity |

Culture rules from day one: credit the recipe you started from, critique the dish not the cook, only rate what you cooked. Promote trusted contributors to moderators early.

Honest cost: early on you'll spend more time hosting (inviting, running themes, replying) than building. Most community sites die from empty rooms, which is why the trial and the launch both start inside groups that already exist.

## What already exists (checked Dec 2026)

| Product | What it does | Gap you fill |
| --- | --- | --- |
| Allrecipes, NYT Cooking | One recipe per page; tweaks buried in comments; "I Made It" / "Mark as Cooked" buttons | Structured versions, ranked by people who cooked them |
| Cookpad | Cooksnaps (photos from people who cooked a recipe) raise a recipe's visibility | Versions with computed differences |
| SuperCook, MyFridgeFood | Pantry search across web recipes | Ranking by cooks, substitutions, community |
| SideChef, PantryAI, ChefGPT, DishGen | AI or photo-based pantry recipes, mostly untested | Human-cooked validation |
| Forkd, Recipe Lineage, fork.recipes, Cooked.wiki | Small apps with recipe forking, lineage or friends' takes | Dish-level version ranking, pantry search, pairing |
| Foodpairing | Flavour pairing, now sold to food companies | Free, playful pairing tied to real results |
| Cooklang | Open plain-text recipe format | A format to export to, not a competitor |
| Yummly | Closed Dec 2024 | Recipe sites die without something people can't get elsewhere |

No single product combines version trees, cooked-only ranking and pantry search. Forking alone isn't new, so don't pitch it as the hook. The hook is "every version of a dish, ranked by people who actually made it."

## Honest risks

1. **Building before anyone uses it.** You could polish features nobody needs. Mitigation: the hallway test at the end of Phase 1 and the trial's exit rules, both before any public promotion.
2. **Empty rooms.** Each of the 63 dishes has one untested starter recipe, and a version needs 3 cook logs to rank. Mitigation: testers cook the starters, launch runs a weekly theme, and "Needs cooks" reads as an invitation.
3. **Ratings without cooking.** Handled by design: only cook logs rank.
4. **Food safety.** Raw eggs, alcohol and allergens need warnings, and world dishes need matched ingredients before their labels work (Phase 1 item 2). No AI-suggested swap without a safety note.
5. **Pairing science is shaky.** The shared-compound idea holds for Western cuisines, but East Asian cuisines tend to avoid shared compounds (Ahn et al., 2011). Present pairing as an experiment scored by real results.
6. **Licensing.** The big recipe datasets are research-only, so they can't be shown or used to seed the site. Starter recipes are written for CoCooked, and dish photos come from Wikimedia Commons with their credits kept.
7. **Free-plan limits.**
   - Supabase's free plan pauses a project after a week without activity, has no automatic backups, and holds 500 MB of data and 1 GB of files.
   - Gmail sends about 500 emails a day.
   - All of this is fine for the trial and a small launch. Revisit it if the site grows.
8. **Search engines.** Big sites and AI answers dominate recipe search, so growth has to come from sharing and community.

## Data sources and licences

| Source | What you get | Licence | Use it for |
| --- | --- | --- | --- |
| USDA FoodData Central | Ingredients, nutrition | Public domain | Canonical ingredient list, nutrition later |
| Open Food Facts | Packaged products, allergens | ODbL (share-alike on the database) | Allergen and diet flags; keep any derived database open if you share it |
| FoodOn ontology | Food taxonomy | Open (check the version's licence) | Ingredient hierarchy ("rum" is a "spirit") for substitutions |
| FlavorDB2 | 25,595 flavour molecules; 936 ingredients linked | CC BY-NC-SA 3.0 | Pairing lab; credit it and follow share-alike |
| FlavorGraph (Sony AI / Korea Univ.) | Food–chemical graph, pairing embeddings | Research release; check the repo licence | Ideas and offline experiments |
| RecipeNLG (2.2M) / Recipe1M | Large recipe corpora | Research only | Offline analysis; never display or seed |
| Your own users | Versions, cook logs, photos | Your terms (D1) | The thing nobody else has |
| Schema.org Recipe (JSON-LD) | Standard markup | Open standard | Search engines and link previews (Phase 1 item 16) |
| Cooklang | Recipe text format | Open spec | Export and import |

## Tech stack (as built)

- **App:**
  - Next.js 16 (TypeScript, App Router) with Tailwind.
  - Hosted on Vercel's free Hobby plan, which is for non-commercial use, and that fits.
- **Database and sign-in:**
  - Supabase free plan (Postgres and Auth); photos will go in Supabase Storage.
  - Email goes through your Gmail account.
- **Search:**
  - Postgres full-text and trigram matching.
  - Pantry search is a SQL query that counts matched and missing ingredients.
- **AI:**
  - None on the site yet.
  - The Claude API arrives with paste-a-recipe parsing and substitution suggestions after launch, and a person confirms every AI output.
- **Tests:** Vitest and Playwright.
- **Code:**
  - github.com/zytalan/CoCooked.
  - The spec is `docs/stage-1-mvp-spec.md`. Its feature details still apply, but its exit criteria (§1) and week plan (§9) are replaced by this roadmap.

## Where AI helps (and where it must not)

| Use | Why | Guardrail |
| --- | --- | --- |
| Parse pasted recipes into structure | Removes the biggest friction in posting | The cook confirms every line |
| Match ingredients to the table | Makes pantry search, diffs and safety labels work | Fallback: the cook picks from a list |
| Suggest substitutions with reasons | Core later feature | Grounded in the curated table, with safety notes |
| Summarize differences between versions | Makes 100 versions browsable | Computed from the structured diff first |
| Summarize comments | Surfaces common tweaks | Links back to the comments |
| Draft new versions | Inspiration | Labelled untested; can't rank until cooked |

## Not a business

CoCooked is a project, not a business (your call, Dec 3). No money-making is planned. Free plans come first, and any paid service is a deliberate choice with its cost written down.

## Starter kit for Claude projects

**Project instructions** (paste into the project's custom instructions):

```
You are my technical lead and building partner for CoCooked, a recipe website where every dish is a family tree of versions, ranked only by people who cooked them. The roadmap in project files sets the order of work; the spec in the repo (docs/stage-1-mvp-spec.md) has the feature details.

Rules:
1. Conclusion first, no filler. Reply in the language I write in.
2. Follow the roadmap's phases: finish the site, then a private trial, then public launch. Never promote the site or contact anyone publicly before the trial's exit checklist passes.
3. Build in small, reviewable steps with tests. For each feature say what it does for the core loop (find → compare → cook → log → make your version) and what to leave out.
4. Only cook-logged ratings rank recipes. Never design features that let un-cooked ratings or AI recipes rank.
5. Food safety before how-to: flag raw eggs, alcohol, allergens, canning/preserving and meat temperatures in any recipe or substitution logic.
6. Licences: check the licence of any dataset, API, image or library before using it; research-only data (RecipeNLG, Recipe1M) is for offline experiments only.
7. Free before paid. Verify current prices, versions and APIs with web search before recommending them.
8. Stack: Next.js + TypeScript + Tailwind, Supabase (Postgres, Auth, Storage), Vercel, Claude API when AI features arrive. Propose changes with a reason; don't drift.
9. Be honest about feasibility and timelines; I'm learning web development while building this.
10. End each work session with one next single action.
```

Work threads: start one thread per Phase 1 item, in order, beginning with item 1.

## Next single action

Start Phase 1 with item 1: give pull-request previews their own database, so nothing a branch does can touch testers' data. Decide D1 before item 3.

## Sources

- [Supabase pricing and free-plan limits](https://supabase.com/pricing)
- [Supabase project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Vercel Web Analytics limits](https://vercel.com/docs/analytics/limits-and-pricing)
- [FlavorDB2 (licence and size)](https://cosylab.iiitd.edu.in/flavordb2)
- [RecipeNLG dataset terms](https://huggingface.co/datasets/mbien/recipe_nlg)
- [Recipe1M (Marin et al.)](https://people.csail.mit.edu/jmarin/docs/tpami19.pdf)
- [FlavorGraph paper](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7806805/)
- [Pantry recipe apps compared, Oct 2026](https://pantryai.io/guides/best-recipe-apps)
- [Forkd (App Store)](https://apps.apple.com/us/app/forkd/id6757679956)
- [Recipe Lineage (Product Hunt)](https://www.producthunt.com/products/recipe-lineage)
- [Cooklang spec](https://cooklang.org/docs/spec/)
- [Open Food Facts data and licence](https://openfoodfacts.github.io)
