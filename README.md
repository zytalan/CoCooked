# TwistDish

TwistDish is a cookbook for people who want to make dinner but have no dish in mind. Start with what is in the kitchen, adjust one suggestion, and learn how each change affects the food.

**[Start here for the current product and design handoff](docs/twistdish/README.md)** · [Dinner walkthrough](docs/twistdish/dinner-flow.md) · [Illustrated cookbook](docs/twistdish/cookbook.md) · [Review and next steps](docs/twistdish/validation.md)

**Today’s app** supports finding dishes, matching pantry ingredients, comparing versions, cooking, logging results and publishing a credited twist. The [original Stage 1 spec](docs/stage-1-mvp-spec.md) describes the earlier plan. The kitchen photo, guided dinner suggestions and illustrated lessons are design work in progress.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

No accounts or Docker needed. Without `DATABASE_URL` the app uses an embedded Postgres (PGlite) in `.data/pglite`, runs the migrations in `supabase/migrations`, and seeds demo data on first start. Without Supabase keys it uses a local username sign-in.

**Deploying:** see [`docs/deploy.md`](docs/deploy.md) (Vercel + Supabase Postgres and Auth).

- Sign in as a demo cook: `alan`, `mei`, `sam`, `priya`, `jordan` or `lee`.
- Or join as someone new: http://localhost:3000/join/founding-cooks
- Start over: `npm run db:reset`

The demo recipes and cook logs are **untested placeholders** so the ranking has something to show. Replace them with the founding group's real versions before anyone else sees the site.

## Tests

```bash
npm test             # unit: ranking, diff, ingredient parser, lineage, safety
npm run test:e2e     # builds, then runs join → dish → compare → cook log → fork in Chromium
npm run typecheck
npm run lint
```

## Layout

```
app/                 routes (spec §4): /, /join/[code], /d/[slug], /d/[slug]/compare, /d/[slug]/tree,
                     /r/[id], /r/[id]/cooked, /r/[id]/fork, /r/[id]/edit, /u/[username]
components/          UI pieces (editor, cook-log form, auth forms)
lib/config.ts        product defaults D1–D8 in one place
lib/strings.ts       UI strings (English only for now)
lib/ranking.ts       D2 Bayesian ranking + "Needs cooks"
lib/diff.ts          fork diff + "differences" line
lib/ingredient-parser.ts  line parser + alias matching (AI parse comes later)
lib/db.ts            Postgres (DATABASE_URL) or embedded PGlite
supabase/migrations  SQL schema
supabase/seed        curated ingredient slice + demo dishes
tests/               unit (Vitest) and e2e (Playwright)
```

## Environment

Production variables are listed in [`docs/deploy.md`](docs/deploy.md). Local-only ones:

| Variable | Default | Purpose |
|---|---|---|
| `PGLITE_DIR` | `.data/pglite` | Where the embedded database lives |
| `SEED_DEMO` | `full` locally, `starter` with `DATABASE_URL` | `full`, `starter` or `none` |
| `SESSION_SECRET` | dev value | Signs the local dev-sign-in cookie |
