# TwistDish — Stage 1 MVP spec

> Historical planning document. For current product decisions, implementation status and the proposed dinner flow, see the [TwistDish handoff](twistdish/README.md).

Version 0.1 · 2026-12-03 · Owner: Alan
Sources: PRD v0.1 (written as "Dishtree", later CoCooked, now TwistDish), roadmap "Stage 1" and "Tech stack".
Status: draft. Items marked **[DECISION]** have a recommendation and need Alan's yes/no. Nothing here is built yet.

## 1. Goal and exit criteria

Stage 1 proves one loop works with real people: **find → compare → cook → log → fork**.

Build time: 6–8 weeks at ~10 h/week.

Continue to Stage 2 (substitutions) if, within 6 weeks of opening to the founding group:
- ≥ 50 real users have signed up, and
- ≥ 20% of cook logs lead to a fork (by the same user, of the same recipe or its dish) within 14 days.

Also watched, not gating: weekly cooked-and-logged variants (north star), % of active users who post or log (target 20%+), pantry searches where the user opens a result with ≤ 1 missing ingredient.

## 2. Decisions to settle

| # | Question | Recommendation |
|---|---|---|
| D1 | Content licence | **Decided 2026-12-07: CC BY-NC-SA 4.0** (was proposed as CC BY-SA 4.0). Recipe text and structure, required on publish; forks keep the parent's licence. Photos and comments: author keeps copyright, grants TwistDish a non-exclusive licence to display. |
| D2 | Ranking at launch | **Bayesian average of cook-log ratings**, not the raw mean. Recipes with < 3 logs sit in a separate "Needs cooks" list. |
| D3 | Ingredient normalization | **Curated canonical table (~300 items) + aliases**, AI maps to it, unmatched lines go to an admin queue. One-level parent ("dark rum" → "rum"). |
| D4 | Seed category | **Desserts and sweet bakes** only, starting with tiramisu from Stage 0. |
| D5 | Cold start / access | **Invite-only** for the founding group, Alan seeds ~30 dishes, one weekly fork challenge run by hand. |
| D6 | Web vs PWA | **Responsive web + web app manifest** (installable icon). No offline, no service worker. |
| D7 | Recipe edits after publish | Allowed. Each edit bumps `revision`; cook logs store the revision they cooked. No full history in MVP. |
| D8 | Language | **English UI only**; recipes may be written in any language. i18n-ready strings, no translations. |

Detail and reasoning for each:

### D1 Content licence — CC BY-SA 4.0 for recipes **[DECISION]**
- Forking is the product. A share-alike licence makes every fork legal by default and forces forks to stay forkable. Lineage credit (the fork tree) is how attribution is satisfied.
- It still allows commercial use, so freemium, affiliate links and B2B insight sales (roadmap monetization) remain open. CC BY-NC would block those.
- Photos are personal and more likely to contain faces/homes; keep them under a display-only grant so a user deleting a photo really removes it.
- Consequence: a published recipe can be deleted by its author only as "withdrawn" (hidden from lists, kept as a tombstone node so forks keep their lineage). The licence itself cannot be revoked.
- Alternative: site-only licence (simpler, but forks of other people's work become a legal grey area). Not recommended.

### D2 Ranking — Bayesian average, cooked-only **[DECISION]**
Moved forward from Stage 3 because it is one SQL expression and fixes the "5.0 from 1 cook beats 4.6 from 40" problem from day one.

```
score = (C × m + Σ ratings) / (C + n)
n = counted cook logs, m = mean rating across all counted logs in that dish (global mean if the dish has < 10), C = 3
```

Rules for which logs count:
- One log per (user, recipe) counts: the latest.
- The recipe's author's own logs don't count.
- AI-generated recipes don't exist in MVP; the rule "untested can't rank" is enforced by the < 3 logs threshold anyway.
- Hidden (moderated) logs don't count.

Dish page sort: "Top" (score desc, then cook count) by default, plus "Newest" and "Most forked". Recipes with n < 3 show under "Needs cooks", newest first, so new forks get visibility instead of being buried.

Not in MVP: taste-personalized "for you" order, cook-reputation weighting.

### D3 Ingredient normalization **[DECISION]**
- `ingredients` table seeded with ~300 dessert/baking/pantry items. Names come from USDA FoodData Central (public domain) where a match exists; `fdc_id` stored for nutrition later.
- Each has aliases (singular/plural, regional names: "heavy cream" = "double cream", "ladyfingers" = "savoiardi"), a category, dietary flags and an `is_staple` flag.
- One-level `parent_id` for generic matching: user has "rum", recipe needs "dark rum" → counts as have. Not the other way round.
- Parse flow: AI gets the recipe text and returns lines with `{quantity, unit, ingredient_text, prep_note, optional}` plus a best guess from the alias list. Server does the final match: exact alias → trigram similarity ≥ 0.6 → AI guess → unmatched.
- Unmatched lines: user picks from a search box or creates a **pending** ingredient (usable immediately in their recipe, excluded from pantry search until an admin approves or merges it).
- Units: store original text plus normalized `quantity` and a unit from a fixed list (g, kg, ml, l, tsp, tbsp, cup, piece, pinch, to taste). No unit conversion or scaling in MVP.
- Staples (water, salt, ice) are ignored by pantry search. Sugar, flour, butter, eggs are **not** staples; they matter for desserts.
- FoodOn hierarchy deferred to Stage 2 (substitutions need roles, not just taxonomy).

### D4 Seed category — desserts **[DECISION]**
- Stage 0 already uses tiramisu, so the variant sheet becomes the first dish's seed.
- Desserts tweak naturally (sugar, alcohol, eggs, dairy), which are exactly the substitutions Stage 2 targets.
- 30 dishes × 3–10 variants ≈ 150 recipes. Suggested first 10: tiramisu, panna cotta, brownies, chocolate chip cookies, banana bread, crème brûlée, cheesecake (baked), mochi, lemon tart, chocolate mousse.
- All seed content written or tested by Alan and the founding group. No scraped text or photos.

### D5 Cold start and access **[DECISION]**
- Sign-up requires an invite link (reusable link per group, e.g. one for the founding chat, one per campus club). Lets Alan open to one group at a time.
- Before opening: Alan seeds every dish so each dish page shows ≥ 3 variants.
- Weekly fork challenge: admin picks a dish and a theme ("alcohol-free tiramisu week"); entries are forks or cook logs posted that week; shown on the home page.
- Each founding cook gets lineage credit visible on their profile from their first fork.

### D6 Web + manifest **[DECISION]**
Responsive web covers phone-in-kitchen use. A manifest gives a home-screen icon for free. Offline and cook mode (screen wake lock, timers) wait for Stage 5.

### D7 Recipe edits **[DECISION]**
Authors fix typos and tweak after cooking again; blocking edits would push them to fork themselves. `revision` on the recipe and on each cook log lets the UI say "3 cooks rated an earlier version". The fork diff is recomputed when either parent or child changes.

### D8 Language **[DECISION]**
Founding group language decides this. If the group is mainly Chinese-speaking, flip to Chinese UI first; the AI parser handles both either way.

## 3. Feature scope

### In
| # | Feature | MVP version | Cut |
|---|---|---|---|
| F1 | Accounts | Email magic link + Google via Supabase Auth; invite link required; username, display name, avatar, short bio | Password login, other OAuth providers |
| F2 | Create recipe | Paste text → AI parse → confirm screen (edit lines, fix ingredient matches) → pick dish (search or request new) → publish under CC BY-SA | URL import, photo-of-card import, AI-written recipes |
| F3 | Dish page | Hero, short description, variant list ranked per D2, "Needs cooks" list, family tree, discussion thread, top forkers | Keepers/maintainers, dish-level taste summary |
| F4 | Recipe page | Ingredients, steps, servings, time, difficulty, tags, "differences vs top variant" line, lineage breadcrumb, cook logs, comments, Fork and "I cooked it" buttons | Scaling, unit conversion, nutrition |
| F5 | Fork | Copy into editor, edit, publish; stores `parent_id` and ingredient diff; family tree view | Merge, side-by-side step diff |
| F6 | Pantry search | Enter ingredients (chips with autocomplete) → recipes grouped by 0 / 1 / 2 missing; filter by dish; shows what's missing | Saved pantry, substitutes-count-as-have (Stage 2) |
| F7 | Name search | Dish and recipe search by title (full-text + trigram) | Filters beyond dish/dietary flag |
| F8 | Cook log | Rating 1–5, taste tags, what I changed (free text), optional photo, date; one counted per user per recipe | Structured "changes" diff, verified-cook badges |
| F9 | Comments | Threaded (2 levels) on recipes and on dishes | Q&A marking, comment summaries |
| F10 | Profiles + follows | Profile: recipes, forks, cook logs, lineage stats; follow users; home feed of followed users' new recipes and cook logs | Taste twins |
| F11 | Lineage credit | Per recipe and per user: descendant forks, cook logs on descendants | Leaderboards |
| F12 | Weekly challenge | Admin-created; challenge page lists entries; banner on home | Voting, prizes, blind tastings |
| F13 | Safety labels | Auto warnings from ingredient flags: raw egg, alcohol, top-9 allergens | Substitution safety logic |
| F14 | Moderation | Report button on recipe/log/comment/photo; admin hides; admin panel for reports and pending ingredients | Community moderators |
| F15 | Small curated substitution table | Read-only, ~30 rows for desserts, shown as "common swaps" on recipe page | AI suggestions, votes, one-click forks (Stage 2) |

### Out (per PRD)
Substitution engine, taste personalization, pairing lab, native/mobile app, meal planning, nutrition, group kitchens, offline, payments.

## 4. Core loop and screens

```
Home ──► Search (name | pantry) ──► Dish page ──► Recipe page ──► Cook log ──► Fork editor ──► new Recipe page
  ▲                                                                                              │
  └──────────────────────── feed / challenge / lineage credit ◄──────────────────────────────────┘
```

| Screen | Path | Contents |
|---|---|---|
| Landing / invite | `/`, `/join/[code]` | Pitch, sign-in; invite code check |
| Home | `/` (signed in) | Current challenge, feed from follows, "needs cooks" picks, popular dishes |
| Search | `/search?q=` · `/pantry` | Name results; pantry chips with grouped results |
| Dish | `/d/[dishSlug]` | Ranked variants, needs cooks, tree, discussion |
| Recipe | `/r/[id]` | See F4 |
| Family tree | `/d/[dishSlug]/tree` | Collapsible tree, node = title, author, score, cook count |
| New recipe | `/new` | Paste → parse → confirm → dish → publish |
| Fork | `/r/[id]/fork` | Editor prefilled; diff preview before publish |
| Cook log | `/r/[id]/cooked` (modal) | See F8 |
| Profile | `/u/[username]` | Recipes, logs, lineage stats, follow |
| Challenge | `/c/[id]` | Theme, dish, entries |
| Admin | `/admin` | Reports, pending ingredients, dishes, challenges, invites |

**Differences line** (F4): computed, not AI. Compare ingredient sets with the dish's top-ranked variant: added, removed, quantity change ≥ 15% on matched items (when units match). Render the top 3 by a fixed priority (alcohol and eggs first, then dairy, then sugar/fat amounts): "uses rum · no eggs · 20% less sugar".

## 5. Data model (Postgres / Supabase)

All tables have `id uuid pk default gen_random_uuid()` and `created_at timestamptz` unless noted. RLS on every table.

```
profiles        id = auth.users.id, username unique, display_name, avatar_url, bio, role ('user'|'admin'), invited_via → invites
invites         code unique, label, max_uses, uses, expires_at, created_by → profiles
dishes          slug unique, name, description, hero_photo_path, category ('dessert'), status ('active'|'requested'), created_by
recipes         dish_id → dishes, parent_id → recipes (null = root), author_id → profiles,
                title, summary, servings int, total_minutes int, difficulty (1–3),
                steps jsonb  -- [{ "n":1, "text":"..." }]
                tags text[], source_note text, licence text default 'CC-BY-SA-4.0',
                status ('draft'|'published'|'withdrawn'|'hidden'), revision int default 1,
                published_at, updated_at
recipe_ingredients  recipe_id, position int, ingredient_id → ingredients (null while unmatched),
                original_text, quantity numeric null, unit text null, prep_note, is_optional bool
ingredients     name unique, category, parent_id → ingredients, fdc_id int null,
                flags text[]  -- 'alcohol','raw_egg_risk','dairy','gluten','egg','nut','peanut','soy','fish','shellfish','sesame','meat'
                is_staple bool, status ('approved'|'pending'), created_by
ingredient_aliases  ingredient_id, alias (unique, lowercased); trigram index on alias
recipe_diffs    recipe_id pk → recipes, parent_id, computed_at,
                diff jsonb  -- {added:[...], removed:[...], changed:[{ingredient_id, from, to, pct}]}
cook_logs       recipe_id, user_id, recipe_revision int, rating smallint 1–5,
                tags text[]  -- fixed set: 'sweeter','less_sweet','boozier','less_boozy','richer','lighter','easier','harder','would_cook_again'
                changes_text, photo_path null, cooked_on date, status ('visible'|'hidden')
comments        target_type ('recipe'|'dish'|'challenge'), target_id, parent_id → comments, author_id, body, status
follows         follower_id, followee_id, pk(follower_id, followee_id)
challenges      dish_id, title, theme, starts_on, ends_on, created_by
challenge_entries  challenge_id, recipe_id null, cook_log_id null, user_id
substitutions   from_ingredient_id, to_ingredient_id, ratio text, context text, notes, safety_note, source ('curated')
reports         target_type, target_id, reporter_id, reason, status ('open'|'actioned'|'dismissed'), handled_by
events          user_id null, name, props jsonb  -- minimal analytics for exit metrics
```

Derived (SQL views, materialize later if slow):
- `recipe_stats(recipe_id, n_counted, avg_rating, score, cook_count, fork_count)` implementing D2.
- `lineage_stats(recipe_id, descendant_forks, descendant_cook_logs)` via recursive CTE on `parent_id`.
- `user_lineage(user_id, forks_inspired, cooks_inspired)` summed over their recipes.

Key rules:
- A fork must have the same `dish_id` as its parent. "This is really a different dish" → admin moves it; not in UI.
- `parent_id` pointing to a withdrawn recipe stays valid (tombstone node).
- Pantry search query (sketch):
  ```sql
  -- :have = uuid[] of the user's ingredients
  select ri.recipe_id,
         count(*) filter (
           where not (i.id = any(:have) or i.parent_id = any(:have))
         ) as missing
  from recipe_ingredients ri
  join ingredients i on i.id = ri.ingredient_id
  where not ri.is_optional and not i.is_staple and i.status = 'approved'
  group by ri.recipe_id
  having count(*) filter (
           where not (i.id = any(:have) or i.parent_id = any(:have))
         ) <= 2
  ```
  then join `recipe_stats` and order by missing, score.

RLS summary:
| Table | Read | Write |
|---|---|---|
| recipes | published/withdrawn: any signed-in user; draft: author; hidden: author + admin | author (insert/update own), admin |
| cook_logs, comments | visible: signed-in users | own rows; admin can set status |
| ingredients | approved: all; pending: creator + admin | insert pending: any user; approve/merge: admin |
| dishes | active: all | admin; any user can insert `requested` |
| profiles | all signed-in | own row (role column admin-only via trigger) |
| invites, reports, events | admin (reporters can insert reports, users insert own events) | admin |

Everything is behind sign-in during Stage 1 (invite-only). Public read and Schema.org JSON-LD turn on when the site opens up.

Storage buckets: `recipe-photos`, `cooklog-photos`, `avatars`. Client resizes to max 1600 px, WebP, ≤ 1 MB. Path prefix = user id so RLS on storage is per-user.

## 6. AI usage

| Use | Model | Guardrail |
|---|---|---|
| Parse pasted recipe → JSON (title, servings, time, ingredient lines, steps) | Haiku-class, structured output (tool schema), temperature 0 | User confirms every line; nothing saved without confirm |
| Suggest ingredient match for unmatched lines | Same call, given top-10 alias candidates | Server validates the id exists; user can override |

Prompt and schema are versioned in the repo. A test set of 20 messy dessert recipes (from Stage 0 sheet and Alan's own) with expected output gates parser changes. Budget: a parse is ~1–2k tokens; at 150 seed + a few hundred user recipes this is well under $5/month. Rate limit: 20 parses per user per day.

## 7. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| App | Next.js 16 (App Router), TypeScript, React Server Components + server actions | Verify latest 16.x at setup |
| UI | Tailwind CSS + a small component kit (shadcn/ui) | |
| DB / auth / storage | Supabase (Postgres, Auth, Storage, RLS) | Free plan; note free projects pause after inactivity — fine during build, upgrade before launch week if it bites |
| Search | Postgres full-text (`tsvector` on titles) + `pg_trgm` on titles and aliases | No Meilisearch/pgvector |
| AI | Claude API, Haiku-class model | Key server-side only |
| Validation | Zod for all inputs and the AI output schema | |
| Tests | Vitest (diff, ranking, pantry, parser fixtures), Playwright for the core loop (create → cook log → fork) | |
| Hosting | Vercel Hobby | Hobby is for non-commercial use; move to Pro before any monetization |
| Migrations | Supabase CLI, SQL migrations in `supabase/migrations` | Seed data as SQL/CSV in `supabase/seed` |
| Formats | Cooklang export of a recipe (download button) | JSON-LD later with public pages |

Proposed repo layout:
```
app/            Next.js routes (see §4)
lib/            db client, ranking, diff, pantry, parser
supabase/       migrations, seed (ingredients, aliases, substitutions, dishes)
tests/          unit + e2e, parser fixtures
docs/           specs (this file)
```

## 8. Safety

- Recipe page shows warnings computed from ingredient flags: raw egg risk (pregnancy, young children, elderly, immunocompromised), contains alcohol, allergens present.
- The curated substitution rows each carry a `safety_note` where relevant (e.g. raw yolk → pasteurized eggs).
- No AI-generated recipes or substitutions in Stage 1.

## 9. Build plan (≈ 7 weeks, ~10 h/week)

| Week | Deliverable |
|---|---|
| 1 | Project setup, Supabase schema + RLS, auth with invite links, deploy to Vercel |
| 2 | Ingredient seed (~300 + aliases), recipe editor (manual), recipe page |
| 3 | AI parse + confirm screen with parser test set |
| 4 | Dishes, fork + diff + differences line, family tree |
| 5 | Cook logs, ranking view, dish page sort, comments |
| 6 | Pantry + name search, profiles, follows, feed, lineage stats |
| 7 | Challenge, reports/admin, safety labels, seed 30 dishes, open to founding group |

Seeding runs in parallel from week 2 using the manual editor.

## 10. Open items not blocking the build
- Domain and trademark check for "TwistDish".
- Privacy policy and terms page (needed before the invite goes out; include the CC BY-SA notice).
- Whether founding group members get an "early cook" badge.
