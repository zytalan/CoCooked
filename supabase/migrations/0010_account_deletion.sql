-- Account deletion (roadmap item 17). The profile row stays so published
-- recipes keep an author and fork credit, but it is renamed "Former cook",
-- unlinked from its sign-in and marked deleted.
alter table profiles drop constraint profiles_status_check;
alter table profiles add constraint profiles_status_check check (status in ('active', 'blocked', 'deleted'));
alter table profiles add column deleted_at timestamptz;
