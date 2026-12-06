-- Comments and questions (roadmap item 13), reports and moderation (item 4).

create table comments (
  id uuid primary key default gen_random_uuid(),
  -- Exactly one target: a recipe (version) or a whole dish.
  recipe_id uuid references recipes(id) on delete cascade,
  dish_id uuid references dishes(id) on delete cascade,
  -- One level of replies: answers to a question, replies to a comment.
  parent_id uuid references comments(id) on delete cascade,
  user_id uuid not null references profiles(id),
  kind text not null default 'comment' check (kind in ('comment', 'question')),
  body text not null check (char_length(body) between 1 and 2000),
  status text not null default 'visible' check (status in ('visible', 'hidden', 'deleted')),
  created_at timestamptz not null default now(),
  check ((recipe_id is null) <> (dish_id is null))
);
create index comments_recipe_idx on comments(recipe_id);
create index comments_dish_idx on comments(dish_id);
create index comments_parent_idx on comments(parent_id);
create index comments_user_idx on comments(user_id, created_at);

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles(id),
  target_type text not null check (target_type in ('recipe', 'cook_log', 'comment', 'profile')),
  target_id uuid not null,
  reason text not null check (reason in ('unsafe', 'spam', 'abuse', 'copyright', 'wrong', 'other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  resolved_by uuid references profiles(id),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);
create index reports_open_idx on reports(status, created_at);

-- Blocked accounts can still sign in and read, but can't post anything.
alter table profiles add column status text not null default 'active' check (status in ('active', 'blocked'));
alter table profiles add column blocked_at timestamptz;

create index recipes_author_created_idx on recipes(author_id, created_at);
create index cook_logs_user_created_idx on cook_logs(user_id, created_at);

alter table comments enable row level security;
alter table reports enable row level security;
