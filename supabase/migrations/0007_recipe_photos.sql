-- A cover photo per recipe version (cook_logs.photo_path already exists).
-- Values are storage keys such as recipe/2026-12/<uuid>.webp; lib/storage.ts turns them into URLs.
alter table recipes add column photo_path text;
