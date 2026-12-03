begin;

create table public.service_providers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 100),
  trade text not null check (trade in (
    'contractor', 'plumber', 'electrician', 'painter', 'mason', 'carpenter', 'tiler', 'waterproofing', 'other'
  )),
  city text not null check (char_length(btrim(city)) between 2 and 80),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  description text not null default '' check (char_length(description) <= 400),
  is_listed boolean not null default true,
  created_at timestamptz not null default now()
);

create index service_providers_owner_idx on public.service_providers (owner_id, created_at desc);
create index service_providers_directory_idx on public.service_providers (created_at desc, id desc) where is_listed;

alter table public.service_providers enable row level security;
revoke all on public.service_providers from public, anon, authenticated;
grant select on public.service_providers to authenticated;
grant insert (name, trade, city, phone, description) on public.service_providers to authenticated;
grant update (name, trade, city, phone, description, is_listed) on public.service_providers to authenticated;

create policy service_providers_read on public.service_providers for select to authenticated
  using ((select auth.uid()) is not null and (is_listed or owner_id = (select auth.uid())));

create policy service_providers_create on public.service_providers for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy service_providers_update on public.service_providers for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

notify pgrst, 'reload schema';
commit;
