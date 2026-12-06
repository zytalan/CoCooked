-- Suggested dishes (roadmap item 10): cooks suggest, the admin approves or rejects.
alter table dishes drop constraint if exists dishes_status_check;
alter table dishes add constraint dishes_status_check check (status in ('active', 'requested', 'rejected'));
alter table dishes add column reviewed_at timestamptz;
create index dishes_created_by_idx on dishes(created_by, created_at);
