# Deploying TwistDish (Vercel + Supabase)

Vercel runs the app. Supabase provides Postgres (data) and Auth (sign-in).
The embedded database used in local dev can't run on Vercel: its filesystem is
read-only apart from a temporary folder that is wiped between requests.

Do the Supabase part first; you'll paste its values into Vercel.

## 1. Supabase

1. Create a project at https://supabase.com/dashboard. Pick the region closest
   to your Vercel functions (Vercel's default is Washington, D.C. `iad1`, so
   **East US (North Virginia)**). Save the database password.
2. **Database connection string.** Click **Connect** at the top of the project.
   Copy the **Transaction pooler** URI (port `6543`) and put your password in
   place of `[YOUR-PASSWORD]`. This is `DATABASE_URL`.
3. **API keys.** Project Settings → API Keys. Copy the **Project URL** and the
   **publishable key** (`sb_publishable_…`; the legacy `anon` key also works).
4. **Auth redirect URLs.** Authentication → URL Configuration:
   - Site URL: `https://<your-project>.vercel.app` (your domain later)
   - Redirect URLs: add `https://<your-project>.vercel.app/auth/callback`
     and `http://localhost:3000/auth/callback`
5. **Email sending.** People sign in with email + password, so email is only
   sent to confirm a new account and for "Forgot your password?" links.
   Supabase's built-in mailer still won't do for real use: it only delivers
   to members of your Supabase team and only **2 emails per hour for the whole
   project** (going over shows "email rate limit exceeded"). Set up custom
   SMTP before inviting cooks. Without a domain, Gmail works:
   - Google account → Security → 2-Step Verification on, then
     https://myaccount.google.com/apppasswords → create an app password.
   - Authentication → Emails → SMTP Settings → Enable custom SMTP. Host
     `smtp.gmail.com`, port `587`, username and sender email = your Gmail
     address, password = the 16-character app password, sender name `TwistDish`.
   - Authentication → Rate Limits: custom SMTP starts at 30 emails/hour;
     raise it (e.g. 100) if needed. Gmail allows about 500 a day.
   With your own domain later, Resend, Brevo or Postmark deliver better.
   Keep **Confirm email** on (Authentication → Sign In / Providers → Email):
   it stops people signing up with an address that isn't theirs.
6. *(Optional) Google sign-in.* Authentication → Sign In / Providers → Google,
   following Supabase's guide to create a Google OAuth client. Then set
   `NEXT_PUBLIC_AUTH_GOOGLE=1` in Vercel.

You don't need to run any SQL by hand. Tables are created on deploy.

## 2. Vercel

1. Import the GitHub repo. Framework preset: Next.js. Leave the build command
   as is: Vercel runs the `vercel-build` script, which applies the migrations
   and, on an empty database, the seed, then builds.
2. Environment variables (Project Settings → Environment Variables, for
   Production and Preview):

| Name | Value | Needed |
|---|---|---|
| `DATABASE_URL` | Transaction pooler URI from step 1.2 | yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL from step 1.3 | yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable (or anon) key from step 1.3 | yes |
| `ADMIN_EMAIL` | the email you'll sign in with; claims the seeded `alan` admin profile that owns the starter recipes | yes |
| `INVITE_CODE` | an invite code, e.g. a few random words. Sign-up is open to anyone (`config.inviteOnly = false`), so invites only record who brought whom; they're required only if you turn `inviteOnly` back on | optional |
| `NEXT_PUBLIC_AUTH_GOOGLE` | `1` to show "Continue with Google" | optional |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain` once you have a custom domain | optional |
| `PREVIEW_DATABASE_URL` | Preview scope only: pooler URI of a second Supabase project for pull-request previews. Without it, each preview runs on a throwaway embedded database with demo data | optional |
| `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`) | Supabase service key, used only on the server to store photos and backups, and to remove the sign-in when someone deletes their account. The Vercel Supabase integration adds it | yes, for photos, backups and account deletion |
| `CRON_SECRET` | Production only: a long random string. Vercel sends it to the daily backup job; without it the job refuses to run | yes, for backups |
| `ANTHROPIC_API_KEY` | Claude API key for paste-a-recipe. Without it, pasted recipes are split by simple rules instead (still works for most tidy recipes). Uses Claude Haiku 5.5, a fraction of a cent per recipe; limited to 15 imports an hour per person | optional |
| `CONTACT_EMAIL` | Address shown on /privacy and /terms for privacy requests and copyright complaints (GDPR and Quebec Law 25 expect a contact). Without it those pages point to the feedback form | recommended |
| `DATABASE_CA_CERT` | Supabase's CA certificate (Database Settings → SSL) for full TLS verification | optional |

3. Deploy. In the build log you should see `db:setup: applied 0001_core.sql`
   … `seeded` … `ingredients: …` … `done`. Later deploys only apply new
   migrations and sync the curated ingredient table
   (`supabase/seed/ingredients*.ts`): new ingredients and aliases are added
   and every recipe line is re-matched, so safety labels stay current.

Pull-request previews (`VERCEL_ENV=preview`) never touch the live database,
even though `DATABASE_URL` is set for Preview too. With `PREVIEW_DATABASE_URL`
they use that database; otherwise each preview server builds a throwaway
embedded database in `/tmp` with the full demo seed (demo cooks and logs), so
you can try posting, reporting and moderating without touching real data.
Data there disappears when Vercel recycles the server, and two servers of the
same preview don't share it.

Photos (cook logs and recipe covers) go to a public Supabase Storage bucket
named `photos`, which `db:setup` creates on the first deploy using
`SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`). If the build log shows
`WARNING Could not create bucket`, create a public bucket called `photos` (and a private one called `backups`)
in Supabase → Storage by hand. Every photo is shrunk to 1600px WebP on the
server, which also strips EXIF (phone GPS position). Previews and local dev
keep photos on disk instead and serve them from `/media/…`.

`INVITE_CODE` and the seed are only used on the first deploy, when the
database is empty. To change the invite later, edit the `invites` table in
Supabase's Table Editor.

## 3. First sign-in

1. Open the site and click **Sign in**, enter `ADMIN_EMAIL`, click the link in the email. You're
   signed in as Alan (admin) and own the 60 starter dishes.
2. Anyone can browse without an account. To cook, fork or edit, people click **Sign in**, enter their email, click the link, then pick a name and username. No invite needed.

## What gets seeded in production

`SEED_DEMO` defaults to `starter` when `DATABASE_URL` is set: the ingredient
list, one invite, your admin profile, the world starter dishes and the dessert
dishes, all recipes authored by you, **no fake cooks and no cook logs**. Every
recipe starts under "Needs cooks". (`full` adds the placeholder cooks and logs
used in local dev; `none` seeds nothing.)

## Backups

Supabase's free plan keeps no backups, so the site makes its own.

- Every day around 09:00 UTC (`vercel.json` cron → `/api/cron/backup`) the whole
  database is saved as one gzipped JSON file in the private `backups` bucket.
  The newest 14 are kept. The daily run also stops Supabase pausing the
  project for inactivity.
- Admin → Backups has "Back up now" and a download link for each file. Download
  one every week or two and keep it somewhere else (a private Drive folder).
  Never commit backups to the repository: it is public.
- Photos are not in these files. They stay in the `photos` bucket.
- `npm run db:backup` with `DATABASE_SETUP_URL` saves a file from your computer.

To restore into a new, empty Supabase project: apply nothing by hand, run
`DATABASE_SETUP_URL=<session pooler URI> npm run db:restore -- <file>.json.gz`.
It applies the migrations, refuses to run if any table already has rows, and
loads every table in one transaction. Sign-in accounts live in Supabase Auth,
not in the backup: after a restore into a new project, people sign up again
with the same email and an admin links `profiles.auth_user_id` to the new user.

## Custom domain

Optional. Vercel → Project → Settings → Domains → add the domain and follow
the DNS instructions. Then update the Supabase Site URL and Redirect URLs,
and set `NEXT_PUBLIC_SITE_URL`.

## Security notes

- The app connects to Postgres directly with `DATABASE_URL`. Row-level
  security is switched on for every table with no policies, so Supabase's
  public Data API (which anyone with the publishable key can call) returns
  nothing. Keep `DATABASE_URL` secret.
- Dev sign-in (username only) is off whenever Supabase is configured, and
  refused on Vercel regardless unless `ALLOW_DEV_AUTH=1`. Don't set that in
  production.
