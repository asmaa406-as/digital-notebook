-- Milestone 3: every new account starts with the six suggested sections.
-- No schema change: only the signup trigger function is replaced, plus a one-time
-- backfill for accounts that currently have no sections. Run once in the SQL Editor.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (
    new.id,
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 60), '')
  );

  insert into public.sections (user_id, name, color, position)
  select new.id, d.name, d.color, d.position
  from (values
    ('التعلّم',    '#4a7fb5', 0),
    ('الملاحظات',  '#e2a93b', 1),
    ('اللياقة',    '#c8553d', 2),
    ('الأماكن',    '#3f8f6b', 3),
    ('الأهداف',    '#8a5bb0', 4),
    ('القوائم',    '#d9739a', 5)
  ) as d(name, color, position);

  return new;
end;
$$;

-- Backfill: existing accounts that have no sections yet.
insert into public.sections (user_id, name, color, position)
select u.id, d.name, d.color, d.position
from auth.users u
cross join (values
  ('التعلّم',    '#4a7fb5', 0),
  ('الملاحظات',  '#e2a93b', 1),
  ('اللياقة',    '#c8553d', 2),
  ('الأماكن',    '#3f8f6b', 3),
  ('الأهداف',    '#8a5bb0', 4),
  ('القوائم',    '#d9739a', 5)
) as d(name, color, position)
where not exists (
  select 1 from public.sections s where s.user_id = u.id
);
