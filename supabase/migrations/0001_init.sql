-- Milestone 2: initial schema, RLS and Storage policies.
-- Run once in the Supabase SQL Editor.

-- ---------------------------------------------------------------------------
-- Helper: keep updated_at fresh
-- ---------------------------------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables (every user-owned row carries user_id)
-- ---------------------------------------------------------------------------
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 60),
  created_at timestamptz not null default now()
);

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  color text not null default '#4a7fb5' check (color ~ '^#[0-9a-fA-F]{6}$'),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- target for pages' composite foreign key (guarantees same owner)
  unique (id, user_id)
);

create index sections_user_position_idx on public.sections (user_id, position);

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  section_id uuid not null,
  title text not null default '' check (char_length(title) <= 200),
  -- exact block schema is defined in Milestone 4
  content jsonb not null default '{}'::jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- a page can only live in a section owned by the same user
  constraint pages_section_same_owner_fk
    foreign key (section_id, user_id)
    references public.sections (id, user_id) on delete cascade
);

create index pages_section_position_idx on public.pages (section_id, position);
create index pages_user_idx on public.pages (user_id);

create trigger sections_set_updated_at
  before update on public.sections
  for each row execute function public.set_updated_at();

create trigger pages_set_updated_at
  before update on public.pages
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Create a profile automatically when a user registers
-- ---------------------------------------------------------------------------
create function public.handle_new_user()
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
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.sections enable row level security;
alter table public.pages enable row level security;

-- Defense in depth: anonymous visitors get no table privileges at all.
revoke all on table public.profiles, public.sections, public.pages from anon;

-- profiles: read and update own row only (created by trigger, removed by cascade)
create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- sections
create policy sections_select_own on public.sections
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy sections_insert_own on public.sections
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy sections_update_own on public.sections
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy sections_delete_own on public.sections
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- pages
create policy pages_select_own on public.pages
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy pages_insert_own on public.pages
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy pages_update_own on public.pages
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy pages_delete_own on public.pages
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Storage: private bucket, files live under "<user_id>/..."
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'notebook-images',
  'notebook-images',
  false,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy notebook_images_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'notebook-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy notebook_images_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'notebook-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy notebook_images_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'notebook-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'notebook-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy notebook_images_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'notebook-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );