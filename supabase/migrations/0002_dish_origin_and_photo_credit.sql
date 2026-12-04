-- World starter dishes: where a dish comes from and who took its hero photo.
alter table dishes add column country text;            -- ISO 3166-1 alpha-2, e.g. 'JP'
alter table dishes add column local_name text;         -- name in the original script, e.g. '肉じゃが'
alter table dishes add column hero_photo_credit text;  -- "Author, licence, source URL" for openly licensed photos
