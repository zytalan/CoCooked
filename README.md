# TwistDish

A recipe site where every dish is a family tree of variants: anyone can fork a recipe, change it, and only people who actually cooked a version get to rank it.

Live at https://twistdish.vercel.app. **Where things stand, what's next and the design status: [`docs/STATUS.md`](docs/STATUS.md).**

Docs: [roadmap](docs/product/roadmap.md) · [PRD](docs/product/PRD.md) · [feature spec](docs/stage-1-mvp-spec.md) · [design archive](docs/design/README.md) · [deploy](docs/deploy.md)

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
