-- BuildSpace members-only Requirements Feed. No existing user data is modified.
begin;
create table public.requirement_posts (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid(),
 category text not null check (category in ('material','labour','contractor')),
 locality text not null check (char_length(btrim(locality)) between 2 and 70),
 title text not null check (char_length(btrim(title)) between 5 and 120),
 details text not null default '' check (char_length(details) <= 2000),
 moderated_hidden boolean not null default false,
 status text not null default 'draft' check(status in ('draft','open','closed')),
 created_at timestamptz not null default now()
);
create index requirement_posts_recent on public.requirement_posts(created_at desc) where status <> 'draft';
create index requirement_posts_owner on public.requirement_posts(owner_id,created_at desc);
create table public.requirement_comments (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.requirement_posts on delete cascade,
 author_id uuid not null default auth.uid(),
 body text not null check (char_length(btrim(body)) between 1 and 600),
 created_at timestamptz not null default now()
);
create index requirement_comments_post on public.requirement_comments(post_id,created_at desc);
create index requirement_comments_author on public.requirement_comments(author_id,created_at desc);
create table public.requirement_quotes (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.requirement_posts on delete cascade,
 author_id uuid not null default auth.uid(),
 body text not null check (char_length(btrim(body)) between 2 and 1200),
 created_at timestamptz not null default now(),
 unique (post_id,author_id)
);
create table public.requirement_reports (
 post_id uuid not null references public.requirement_posts on delete cascade,
 author_id uuid not null default auth.uid(),
 reason text not null check (char_length(btrim(reason)) between 3 and 400),
 created_at timestamptz not null default now(),
 primary key (post_id,author_id)
);
alter table public.requirement_posts enable row level security;
alter table public.requirement_comments enable row level security;
alter table public.requirement_quotes enable row level security;
alter table public.requirement_reports enable row level security;
revoke all on public.requirement_posts, public.requirement_comments, public.requirement_quotes, public.requirement_reports from public, anon, authenticated;
grant select on public.requirement_posts, public.requirement_comments, public.requirement_quotes to authenticated;
grant insert (category,locality,title,details), update (category,locality,title,details,status) on public.requirement_posts to authenticated;
grant insert (post_id,body) on public.requirement_comments to authenticated;
grant insert (post_id,body) on public.requirement_quotes to authenticated;
grant insert (post_id,reason) on public.requirement_reports to authenticated;
create policy member_read_posts on public.requirement_posts for select to authenticated
 using (not moderated_hidden and (status <> 'draft' or owner_id = (select auth.uid())));
create policy owner_add_draft on public.requirement_posts for insert to authenticated
 with check (owner_id = (select auth.uid()) and status = 'draft');
create policy owner_edit_post on public.requirement_posts for update to authenticated
 using (not moderated_hidden and owner_id = (select auth.uid())) with check (not moderated_hidden and owner_id = (select auth.uid()));
create policy member_read_comments on public.requirement_comments for select to authenticated
 using (exists (select 1 from public.requirement_posts p where p.id = post_id and p.status <> 'draft'));
create policy member_comment_open on public.requirement_comments for insert to authenticated
 with check (author_id = (select auth.uid()) and exists (select 1 from public.requirement_posts p where p.id = post_id and p.status = 'open'));
create policy participant_read_quote on public.requirement_quotes for select to authenticated
 using (author_id = (select auth.uid()) or exists (select 1 from public.requirement_posts p where p.id = post_id and p.owner_id = (select auth.uid())));
create policy member_quote_open on public.requirement_quotes for insert to authenticated
 with check (author_id = (select auth.uid()) and exists (select 1 from public.requirement_posts p where p.id = post_id and p.status = 'open' and p.owner_id <> (select auth.uid())));
create policy member_report_post on public.requirement_reports for insert to authenticated
 with check (author_id = (select auth.uid()) and exists (select 1 from public.requirement_posts p where p.id = post_id and p.status <> 'draft' and p.owner_id <> (select auth.uid())));
-- Prevent Supabase anonymous sign-in accounts from taking part, if enabled.
do $$
declare relation text;
begin
 foreach relation in array array['requirement_posts','requirement_comments','requirement_quotes','requirement_reports']
 loop
  execute format('create policy real_members_only on public.%I as restrictive for all to authenticated using (coalesce((select auth.jwt())->>''is_anonymous'',''false'') <> ''true'') with check (coalesce((select auth.jwt())->>''is_anonymous'',''false'') <> ''true'')',relation);
 end loop;
end $$;

alter table public.requirement_posts add constraint requirements_post_no_contacts check
 ((locality || ' ' || title || ' ' || details) !~* '([0-9][ .()+-]*){10}|[[:alnum:]._%+-]+@[[:alnum:].-]+[.][[:alpha:]]{2,}');
alter table public.requirement_comments add constraint requirements_comment_no_contacts check
 (body !~* '([0-9][ .()+-]*){10}|[[:alnum:]._%+-]+@[[:alnum:].-]+[.][[:alpha:]]{2,}');

create function public.requirements_limit_writes() returns trigger
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); tally integer;
begin
 if uid is null then return new; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(tg_table_name || uid::text,0));
 if tg_table_name = 'requirement_posts' then
  select count(*) into tally from public.requirement_posts where owner_id = uid and created_at > now() - interval '1 day';
  if tally >= 5 then raise exception 'Daily limit reached (5 requirements).'; end if;
 else
  select count(*) into tally from public.requirement_comments where author_id = uid and created_at > now() - interval '1 hour';
  if tally >= 20 then raise exception 'Hourly limit reached (20 comments).'; end if;
 end if;
 return new;
end;
$$;
revoke all on function public.requirements_limit_writes() from public;
create trigger requirement_post_limit before insert on public.requirement_posts for each row execute function public.requirements_limit_writes();
create trigger requirement_comment_limit before insert on public.requirement_comments for each row execute function public.requirements_limit_writes();
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
 values ('requirements-private','requirements-private',false,3145728,array['image/webp','application/pdf'])
 on conflict (id) do nothing;
-- No client-side policies on this bucket: only the authenticated app route accesses it.
commit;
