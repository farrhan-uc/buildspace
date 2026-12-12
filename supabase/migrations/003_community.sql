create table public.builder_profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 100),
  role text not null check (role in ('contractor','supplier','provider','homeowner')),
  trade text check (trade in ('contractor','plumber','electrician','painter','mason','carpenter','tiler','waterproofing','other')),
  city text check (char_length(city) <= 80),
  bio text check (char_length(bio) <= 350),
  avatar text,
  member_since timestamptz not null,
  check ((role = 'provider') = (trade is not null))
);
create table public.builder_profile_private (
  id uuid primary key references auth.users on delete cascade,
  age integer not null check (age between 18 and 120),
  pin text check (pin ~ '^[1-9][0-9]{5}$')
);
create table public.feed_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.builder_profiles on delete cascade,
  kind text not null check (kind in ('need','offer','question','update')),
  category text not null check (category in ('house','waterproofing','plumbing','electrical','painting','flooring','materials','design','other')),
  title text not null check (char_length(trim(title)) between 5 and 120),
  body text not null check (char_length(trim(body)) between 10 and 2500),
  city text check (char_length(city) <= 80),
  pin text check (pin ~ '^[1-9][0-9]{5}$'),
  area integer check (area between 1 and 10000000),
  budget_min integer check (budget_min >= 0),
  budget_max integer check (budget_max >= 0),
  timeline text check (char_length(timeline) <= 80),
  closed boolean not null default false,
  created_at timestamptz not null default now(),
  check (budget_min <= budget_max)
);
create table public.feed_uploads (
  path text primary key,
  owner_id uuid not null references auth.users on delete cascade,
  name text not null,
  mime text not null,
  bytes integer not null check (bytes > 0 and bytes <= 52428800),
  verified boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.feed_media (
  path text primary key references public.feed_uploads on delete cascade,
  post_id uuid not null references public.feed_posts on delete cascade,
  name text not null,
  mime text not null
);
create table public.feed_likes (
  post_id uuid not null references public.feed_posts on delete cascade,
  user_id uuid not null references public.builder_profiles on delete cascade,
  primary key (post_id,user_id)
);
create table public.feed_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.feed_posts on delete cascade,
  author_id uuid not null references public.builder_profiles on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create table public.feed_interests (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.feed_posts on delete cascade,
  sender_id uuid not null references public.builder_profiles on delete cascade,
  owner_id uuid not null references public.builder_profiles on delete cascade,
  message text not null check (char_length(trim(message)) between 1 and 800),
  quote integer check (quote >= 0),
  preferred_time text check (char_length(preferred_time) <= 80),
  share_phone boolean not null default false,
  owner_reply text check (char_length(trim(owner_reply)) between 1 and 800),
  owner_share_phone boolean not null default false,
  created_at timestamptz not null default now(),
  unique (post_id,sender_id),
  check (sender_id <> owner_id)
);
create table public.feed_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient uuid not null references public.builder_profiles on delete cascade,
  actor uuid not null references public.builder_profiles on delete cascade,
  post_id uuid not null references public.feed_posts on delete cascade,
  kind text not null check (kind in ('like','comment','interest','reply')),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique(recipient,actor,post_id,kind)
);
create table public.feed_reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid references auth.users on delete set null,
  target_type text not null check (target_type in ('post','comment','user')),
  target_id uuid not null,
  reason text not null check (char_length(trim(reason)) between 3 and 500),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (reporter,target_type,target_id)
);
create table public.feed_blocks (
  blocker uuid references auth.users on delete cascade,
  blocked uuid references auth.users on delete cascade,
  primary key (blocker,blocked),
  check (blocker <> blocked)
);
create table public.feed_write_limits (
  user_id uuid references auth.users on delete cascade,
  kind text not null,
  window_start timestamptz not null,
  count integer not null,
  primary key (user_id,kind)
);
create index feed_posts_cursor on public.feed_posts(closed,created_at desc,id desc);
create index feed_posts_filter on public.feed_posts(category,kind,closed);
create index feed_posts_city on public.feed_posts(lower(city),pin);
create index feed_posts_author on public.feed_posts(author_id,created_at desc);
create index feed_comments_post on public.feed_comments(post_id,created_at);
create index feed_comments_author on public.feed_comments(author_id);
create index feed_media_post on public.feed_media(post_id);
create index feed_interests_owner on public.feed_interests(owner_id,created_at desc);
create index feed_notifications_recipient on public.feed_notifications(recipient,read_at,created_at desc);
create index feed_uploads_owner on public.feed_uploads(owner_id,created_at);
create index feed_blocks_reverse on public.feed_blocks(blocked,blocker);

-- Writes run through the checked RPC. Direct table privileges expose only policy-filtered reads.
do $$
declare name text;
begin
  foreach name in array array['builder_profiles','builder_profile_private','feed_posts','feed_uploads','feed_media','feed_likes','feed_comments','feed_interests','feed_notifications','feed_reports','feed_blocks','feed_write_limits']
  loop
    execute format('alter table public.%I enable row level security',name);
    execute format('revoke all on public.%I from public, anon, authenticated',name);
    execute format('grant all on public.%I to service_role',name);
  end loop;
end $$;
grant select on public.builder_profiles,public.builder_profile_private,public.feed_posts,public.feed_media,public.feed_likes,public.feed_comments,public.feed_interests,public.feed_notifications,public.feed_blocks to authenticated;

create function public.feed_visible(member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and not exists (
    select 1 from public.feed_blocks b where (b.blocker=auth.uid() and b.blocked=member)
      or (b.blocked=auth.uid() and b.blocker=member)
  )
$$;
revoke all on function public.feed_visible(uuid) from public,anon;
grant execute on function public.feed_visible(uuid) to authenticated;
create policy builder_profiles_read on public.builder_profiles for select to authenticated using (public.feed_visible(id));
create policy builder_age_owner on public.builder_profile_private for select to authenticated using (id=auth.uid());
create policy feed_posts_read on public.feed_posts for select to authenticated using (public.feed_visible(author_id));
create policy feed_media_read on public.feed_media for select to authenticated using (exists(select 1 from public.feed_posts p where p.id=post_id));
create policy feed_likes_read on public.feed_likes for select to authenticated using (public.feed_visible(user_id) and exists(select 1 from public.feed_posts p where p.id=post_id));
create policy feed_comments_read on public.feed_comments for select to authenticated using (public.feed_visible(author_id) and exists(select 1 from public.feed_posts p where p.id=post_id));
create policy feed_interests_parties on public.feed_interests for select to authenticated using (
  (sender_id=auth.uid() or owner_id=auth.uid()) and public.feed_visible(case when sender_id=auth.uid() then owner_id else sender_id end));
create policy feed_notifications_owner on public.feed_notifications for select to authenticated using (recipient=auth.uid() and public.feed_visible(actor));
create policy feed_blocks_owner on public.feed_blocks for select to authenticated using (blocker=auth.uid());

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('buildspace-community','buildspace-community',false,52428800,
  array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime','application/pdf'])
on conflict (id) do nothing;

create function public.feed_interest_count(post uuid) returns integer
language sql stable security definer set search_path = '' as $$
 select count(*)::integer from public.feed_interests i
 join public.feed_posts p on p.id=i.post_id
 where i.post_id=post and public.feed_visible(p.author_id) and public.feed_visible(i.sender_id)
$$;
revoke all on function public.feed_interest_count(uuid) from public,anon;
grant execute on function public.feed_interest_count(uuid) to authenticated;

create view public.feed_cards with (security_invoker=true) as
select p.*, b.name author_name,b.role author_role,b.avatar author_avatar,
  l.likes,c.comments,pi.interests, l.liked,
  (l.likes+c.comments+pi.interests) activity,
  concat_ws(' ',p.title,p.body,p.city,p.pin) search_text
from public.feed_posts p join public.builder_profiles b on b.id=p.author_id
cross join lateral (select count(*)::int likes,coalesce(bool_or(user_id=auth.uid()),false) liked from public.feed_likes where post_id=p.id) l
cross join lateral (select count(*)::int comments from public.feed_comments where post_id=p.id) c
cross join lateral (select public.feed_interest_count(p.id) interests) pi;

grant select on public.feed_cards to authenticated;
revoke all on public.feed_cards from public,anon;

create function public.feed_phones(post uuid) returns table(interest_id uuid, phone text)
language sql stable security definer set search_path = '' as $$
 select i.id,u.phone
 from public.feed_interests i
 join auth.users u on u.id=case when i.owner_id=auth.uid() then i.sender_id else i.owner_id end
 where i.post_id=post and u.phone_confirmed_at is not null
 and public.feed_visible(u.id)
 and ((i.owner_id=auth.uid() and i.share_phone) or (i.sender_id=auth.uid() and i.owner_share_phone))
$$;
revoke all on function public.feed_phones(uuid) from public,anon;
grant execute on function public.feed_phones(uuid) to authenticated;

create function public.community_write(op text, payload jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  target uuid;
  owner uuid;
  result uuid;
  created timestamptz;
  limit_count int;
  event_kind text;
  closed boolean;
  media_paths text[];
  upload_path text;
begin
  if me is null then raise exception 'auth'; end if;
  if op='read_notifications' then
    update public.feed_notifications set read_at=now() where recipient=me and read_at is null;
    return null;
  end if;
  select u.created_at into created from auth.users u where u.id=me and nullif(u.phone,'') is not null and u.phone_confirmed_at is not null;
  if not found then raise exception 'phone'; end if;

  insert into public.feed_write_limits(user_id,kind,window_start,count)
  values (me,op,date_trunc('hour',now()),1)
  on conflict(user_id,kind) do update set
    count=case when feed_write_limits.window_start=excluded.window_start then feed_write_limits.count+1 else 1 end,
    window_start=excluded.window_start
  returning count into limit_count;
  if limit_count > (case op when 'post' then 5 when 'comment' then 20 when 'interest' then 10 when 'report' then 10 when 'like' then 120 else 30 end) then
    raise exception 'limit';
  end if;

  if op='profile' then
    upload_path := nullif(payload->>'avatar','');
    if upload_path is not null and not exists(
      select 1 from public.feed_uploads u where u.path=upload_path and u.owner_id=me and u.verified and u.mime like 'image/%'
      and (u.created_at>now()-interval '12 hours' or exists(select 1 from public.builder_profiles b where b.id=me and b.avatar=u.path))
      and not exists(select 1 from public.feed_media m where m.path=u.path)
    ) then raise exception 'media'; end if;
    insert into public.builder_profiles(id,name,role,trade,city,bio,avatar,member_since)
    values(me,trim(payload->>'name'),payload->>'role',nullif(payload->>'trade',''),nullif(trim(payload->>'city'),''),nullif(trim(payload->>'bio'),''),upload_path,created)
    on conflict(id) do update set name=excluded.name,role=excluded.role,trade=excluded.trade,city=excluded.city,bio=excluded.bio,avatar=excluded.avatar;
    insert into public.builder_profile_private(id,age,pin) values(me,(payload->>'age')::int,nullif(payload->>'pin',''))
      on conflict(id) do update set age=excluded.age,pin=excluded.pin;
    return me;
  end if;

  if op='upload' then return me; end if;
  if not exists(select 1 from public.builder_profiles where id=me) then raise exception 'profile'; end if;
  target := (payload->>'id')::uuid;
  if op='block' or op='unblock' then
    if op='block' then
      if not exists(select 1 from public.builder_profiles where id=target) then raise exception 'missing'; end if;
      insert into public.feed_blocks values(me,target) on conflict do nothing;
    else delete from public.feed_blocks where blocker=me and blocked=target;
    end if;
    return target;
  elsif op='report' then
    if not (
      (payload->>'type'='post' and exists(select 1 from public.feed_posts where id=target and public.feed_visible(author_id))) or
      (payload->>'type'='comment' and exists(select 1 from public.feed_comments c join public.feed_posts p on p.id=c.post_id where c.id=target and public.feed_visible(c.author_id) and public.feed_visible(p.author_id))) or
      (payload->>'type'='user' and exists(select 1 from public.builder_profiles where id=target and public.feed_visible(id)))
    ) then raise exception 'missing'; end if;
    insert into public.feed_reports(reporter,target_type,target_id,reason) values(me,payload->>'type',target,trim(payload->>'reason')) on conflict do nothing;
    return target;
  end if;

  if op='edit_comment' or op='delete_comment' then
    if op='edit_comment' then
      update public.feed_comments c set body=trim(payload->>'body') where c.id=target and c.author_id=me
        and exists(select 1 from public.feed_posts p where p.id=c.post_id and public.feed_visible(p.author_id)) returning c.id into result;
    else delete from public.feed_comments where id=target and author_id=me returning id into result;
    end if;
    if result is null then raise exception 'missing'; end if;
    return result;
  elsif op='reply' then
    update public.feed_interests set owner_reply=trim(payload->>'message'),owner_share_phone=coalesce((payload->>'share')::boolean,false)
      where id=target and owner_id=me and public.feed_visible(sender_id)
      returning sender_id,post_id into owner,result;
    if result is null then raise exception 'missing'; end if;
    insert into public.feed_notifications(recipient,actor,post_id,kind) values(owner,me,result,'reply')
      on conflict(recipient,actor,post_id,kind) do update set read_at=null,created_at=now();
    return result;
  end if;

  if op<>'post' then
    select p.author_id,p.closed into owner,closed from public.feed_posts p
      where p.id=target and public.feed_visible(p.author_id) for update;
    if not found then raise exception 'missing'; end if;
  end if;
  if op in ('post','edit_post') then
    if op='edit_post' and owner<>me then raise exception 'missing'; end if;
    if op='post' and exists(select 1 from public.feed_posts where author_id=me and lower(title)=lower(trim(payload->>'title'))
       and lower(body)=lower(trim(payload->>'body')) and created_at > now()-interval '1 day') then raise exception 'duplicate'; end if;
    if op='post' then
      insert into public.feed_posts(author_id,kind,category,title,body,city,pin,area,budget_min,budget_max,timeline)
      values(me,payload->>'kind',payload->>'category',trim(payload->>'title'),trim(payload->>'body'),nullif(trim(payload->>'city'),''),
        nullif(payload->>'pin',''),(payload->>'area')::int,(payload->>'budget_min')::int,(payload->>'budget_max')::int,nullif(trim(payload->>'timeline'),''))
      returning id into target;
    else
      update public.feed_posts set kind=payload->>'kind',category=payload->>'category',title=trim(payload->>'title'),body=trim(payload->>'body'),
        city=nullif(trim(payload->>'city'),''),pin=nullif(payload->>'pin',''),area=(payload->>'area')::int,
        budget_min=(payload->>'budget_min')::int,budget_max=(payload->>'budget_max')::int,timeline=nullif(trim(payload->>'timeline'),'') where id=target;
    end if;
    select array(select distinct value from jsonb_array_elements_text(coalesce(payload->'media','[]'::jsonb))) into media_paths;
    if cardinality(media_paths)>5 then raise exception 'media'; end if;
    delete from public.feed_media where post_id=target and not(path=any(media_paths));
    foreach upload_path in array media_paths loop
      if exists(select 1 from public.feed_media m where m.path=upload_path and m.post_id=target) then continue; end if;
      insert into public.feed_media(path,post_id,name,mime)
        select u.path,target,u.name,u.mime from public.feed_uploads u
        where u.path=upload_path and u.owner_id=me and u.verified and u.created_at>now()-interval '12 hours'
          and not exists(select 1 from public.builder_profiles b where b.avatar=u.path);
      if not found then raise exception 'media'; end if;
    end loop;
    return target;
  elsif op in ('close','delete_post') then
    if owner<>me then raise exception 'missing'; end if;
    if op='close' then update public.feed_posts set closed=true where id=target;
    else delete from public.feed_posts where id=target;
    end if;
    return target;
  elsif op='like' then
    if (payload->>'active')::boolean then
      insert into public.feed_likes values(target,me) on conflict do nothing;
      if found then event_kind := 'like'; end if;
    else
      delete from public.feed_likes where post_id=target and user_id=me;
      delete from public.feed_notifications where post_id=target and actor=me and recipient=owner and kind='like';
    end if;
  elsif op='comment' then
    if exists(select 1 from public.feed_comments where post_id=target and author_id=me and lower(body)=lower(trim(payload->>'body')) and created_at>now()-interval '10 minutes') then raise exception 'duplicate'; end if;
    insert into public.feed_comments(post_id,author_id,body) values(target,me,trim(payload->>'body'));
    event_kind := 'comment';
  elsif op='interest' then
    if owner=me or closed then raise exception 'closed'; end if;
    insert into public.feed_interests(post_id,sender_id,owner_id,message,quote,preferred_time,share_phone)
    values(target,me,owner,trim(payload->>'message'),(payload->>'quote')::int,nullif(trim(payload->>'preferred_time'),''),coalesce((payload->>'share')::boolean,false))
    on conflict(post_id,sender_id) do nothing;
    if not found then raise exception 'duplicate'; end if;
    event_kind := 'interest';
  else raise exception 'invalid';
  end if;
  if event_kind is not null and owner<>me then
    insert into public.feed_notifications(recipient,actor,post_id,kind) values(owner,me,target,event_kind)
      on conflict(recipient,actor,post_id,kind) do update set read_at=null,created_at=now();
  end if;
  return target;
end $$;
revoke all on function public.community_write(text,jsonb) from public,anon;
grant execute on function public.community_write(text,jsonb) to authenticated;

-- Only the maintenance service may enumerate and prune expired, unlinked community objects.
create function public.community_orphans() returns setof text
language sql stable security definer set search_path = '' as $$
  select candidates.path
  from (
    select o.name as path from storage.objects o
      where o.bucket_id='buildspace-community' and o.created_at < now()-interval '24 hours'
    union
    select u.path from public.feed_uploads u where u.created_at < now()-interval '24 hours'
  ) candidates
  where not exists(select 1 from public.feed_media m where m.path=candidates.path)
    and not exists(select 1 from public.builder_profiles b where b.avatar=candidates.path)
    and not exists(select 1 from public.feed_uploads u where u.path=candidates.path and u.created_at >= now()-interval '24 hours')
  order by candidates.path limit 200
$$;
revoke all on function public.community_orphans() from public,anon,authenticated;
grant execute on function public.community_orphans() to service_role;
create function public.community_list(filters jsonb) returns setof public.feed_cards
language sql stable set search_path = '' as $$
  select c.* from public.feed_cards c
  where (coalesce(filters->>'category','')='' or c.category=filters->>'category')
    and (coalesce(filters->>'kind','')='' or c.kind=filters->>'kind')
    and (coalesce(filters->>'role','')='' or c.author_role=filters->>'role')
    and (coalesce(filters->>'status','')='' or c.closed=(filters->>'status'='closed'))
    and (coalesce(filters->>'place','')='' or strpos(lower(coalesce(c.city,'') || ' ' || coalesce(c.pin,'')),lower(filters->>'place'))>0)
    and (coalesce(filters->>'search','')='' or strpos(lower(c.search_text),lower(filters->>'search'))>0)
    and (coalesce(filters->>'view','')<>'mine' or c.author_id=auth.uid())
    and (coalesce(filters->>'view','')<>'responses' or (c.author_id=auth.uid() and (c.comments+c.interests)>0))
    and (coalesce(filters->>'author','')='' or c.author_id::text=filters->>'author')
  order by c.closed,
    case when filters->>'sort'='near' then (
      case when c.pin in (select pin from public.builder_profile_private where id=auth.uid()) then 0
        when lower(c.city) in (select lower(city) from public.builder_profiles where id=auth.uid()) then 1 else 2 end
    ) end,
    case when filters->>'sort'='active' then c.activity end desc nulls last,
    c.created_at desc,c.id desc
  limit 16 offset least(100000,greatest(0,coalesce((filters->>'offset')::integer,0)))
$$;
revoke all on function public.community_list(jsonb) from public,anon;
grant execute on function public.community_list(jsonb) to authenticated;
