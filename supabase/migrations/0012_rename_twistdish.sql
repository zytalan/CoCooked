-- 2026-12-07: the site is renamed from CoCooked to TwistDish. Seeded text that
-- already sits in the database names the old site; update it in place.
update recipes set source_note = replace(source_note, 'CoCooked', 'TwistDish')
 where source_note like '%CoCooked%';
update dishes set description = replace(description, 'CoCooked', 'TwistDish')
 where description like '%CoCooked%';
