create or replace function public.community_write(op text, payload jsonb) returns uuid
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
  select u.created_at into created from auth.users u where u.id=me and (
    (nullif(u.phone,'') is not null and u.phone_confirmed_at is not null)
    or (
      op in ('profile','upload','post','edit_post','close','delete_post')
      and nullif(u.email,'') is not null and u.email_confirmed_at is not null
    )
  );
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
