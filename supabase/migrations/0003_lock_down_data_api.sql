-- The app talks to Postgres directly (DATABASE_URL, a role that bypasses RLS).
-- Supabase also exposes every public table through its REST/GraphQL Data API
-- to anyone holding the public anon key. Turning RLS on with no policies
-- closes that door: the Data API sees nothing, the app is unaffected.
-- Real per-table policies (spec §5) come when the browser talks to Supabase directly.
alter table _migrations enable row level security;
alter table profiles enable row level security;
alter table invites enable row level security;
alter table dishes enable row level security;
alter table ingredients enable row level security;
alter table ingredient_aliases enable row level security;
alter table recipes enable row level security;
alter table recipe_ingredients enable row level security;
alter table recipe_diffs enable row level security;
alter table cook_logs enable row level security;
