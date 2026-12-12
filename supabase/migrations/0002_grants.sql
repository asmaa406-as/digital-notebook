-- Newer Supabase projects do not grant table privileges to API roles by default.
-- RLS policies decide WHICH rows; these grants decide whether the role may touch the table at all.
-- Run once in the SQL Editor after 0001_init.sql.

grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.sections to authenticated;
grant select, insert, update, delete on table public.pages to authenticated;
