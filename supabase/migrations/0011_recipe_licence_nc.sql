-- D1 decided 2026-12-07: new recipes use CC BY-NC-SA 4.0. The site owner
-- relicenses the recipes the owner's own profile published (the seeded
-- starter set). Recipes by anyone else keep the licence they chose when
-- publishing; forks of them stay CC BY-SA (ShareAlike).
update recipes set licence = 'CC-BY-NC-SA-4.0'
 where licence = 'CC-BY-SA-4.0'
   and author_id in (select id from profiles where role = 'admin');
alter table recipes alter column licence set default 'CC-BY-NC-SA-4.0';
