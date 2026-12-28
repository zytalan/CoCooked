-- TwistDish (then named CoCooked) Stage 1 core schema (spec §5).
-- Plain Postgres so it runs on Supabase and on embedded PGlite for local dev.
-- Not yet included (later PRs): comments, follows, challenges, substitutions,
-- reports, events, storage buckets, RLS policies, Supabase Auth link.

create table profiles (
  id uuid primary key default gen_random_uuid(),
  -- Will reference auth.users(id) once Supabase Auth replaces dev sign-in.
  auth_user_id uuid unique,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null,
  avatar_url text,
  bio text,
  role text not null default 'user' check (role in ('user', 'admin')),
  invited_via uuid,
  created_at timestamptz not null default now()
);

create table invites (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  label text not null,
  max_uses int,
  uses int not null default 0,
  expires_at timestamptz,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

alter table profiles
  add constraint profiles_invited_via_fkey foreign key (invited_via) references invites(id);

create table dishes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  hero_photo_path text,
  category text not null,
  status text not null default 'active' check (status in ('active', 'requested')),
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table ingredients (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text not null,
  parent_id uuid references ingredients(id),
  fdc_id int,
  flags text[] not null default '{}',
  is_staple boolean not null default false,
  status text not null default 'approved' check (status in ('approved', 'pending')),
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table ingredient_aliases (
  id uuid primary key default gen_random_uuid(),
  ingredient_id uuid not null references ingredients(id) on delete cascade,
  alias text not null unique check (alias = lower(alias)),
  created_at timestamptz not null default now()
);

create table recipes (
  id uuid primary key default gen_random_uuid(),
  dish_id uuid not null references dishes(id),
  parent_id uuid references recipes(id),
  author_id uuid not null references profiles(id),
  title text not null,
  summary text not null default '',
  servings int,
  total_minutes int,
  difficulty smallint check (difficulty between 1 and 3),
  steps jsonb not null default '[]',
  tags text[] not null default '{}',
  source_note text,
  licence text not null,
  status text not null default 'published'
    check (status in ('draft', 'published', 'withdrawn', 'hidden')),
  revision int not null default 1,
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index recipes_dish_idx on recipes(dish_id);
create index recipes_parent_idx on recipes(parent_id);

create table recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  position int not null,
  ingredient_id uuid references ingredients(id),
  original_text text not null,
  quantity numeric,
  unit text,
  prep_note text,
  is_optional boolean not null default false,
  created_at timestamptz not null default now(),
  unique (recipe_id, position)
);

create table recipe_diffs (
  recipe_id uuid primary key references recipes(id) on delete cascade,
  parent_id uuid not null references recipes(id),
  diff jsonb not null,
  computed_at timestamptz not null default now()
);

create table cook_logs (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id),
  user_id uuid not null references profiles(id),
  recipe_revision int not null,
  rating smallint not null check (rating between 1 and 5),
  tags text[] not null default '{}',
  changes_text text,
  photo_path text,
  cooked_on date not null default current_date,
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at timestamptz not null default now()
);
create index cook_logs_recipe_idx on cook_logs(recipe_id);
create index cook_logs_user_idx on cook_logs(user_id);
