-- Follow cooks and see what they make (feed), plus weekly cook-along challenges.
create table follows (
  follower_id uuid not null references profiles(id) on delete cascade,
  followee_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee_idx on follows(followee_id);
alter table follows enable row level security;

-- A challenge = "cook any version of <dish> between these dates". Cook logs of that
-- dish dated inside the window are its entries; nothing extra is stored per entry.
create table challenges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  dish_id uuid not null references dishes(id),
  starts_on date not null,
  ends_on date not null,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);
create index challenges_dates_idx on challenges(starts_on, ends_on);
alter table challenges enable row level security;
