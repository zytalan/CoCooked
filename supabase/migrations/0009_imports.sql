-- Paste-a-recipe calls, so imports (which may call the Claude API) can be rate limited.
-- Only who and when: the pasted text is never stored.
create table imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  used_ai boolean not null default false,
  created_at timestamptz not null default now()
);
create index imports_user_idx on imports(user_id, created_at);
alter table imports enable row level security;
