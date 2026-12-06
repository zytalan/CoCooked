-- Feedback link on every page (roadmap item 18).
create table feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  page text check (char_length(page) <= 300),
  body text not null check (char_length(body) between 2 and 3000),
  contact text check (char_length(contact) <= 200),
  status text not null default 'new' check (status in ('new', 'done')),
  created_at timestamptz not null default now()
);
create index feedback_created_idx on feedback(created_at);
alter table feedback enable row level security;
