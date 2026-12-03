begin;
-- All chat data is accessed through checked RPCs. No direct table writes.
create table if not exists public.tavern_rooms(id uuid primary key default gen_random_uuid(),kind text not null check(kind in('public','dm','group')),name text not null default '',owner_id uuid references public.profiles(id),dm_key text unique,created_at timestamptz not null default now());
create unique index if not exists tavern_one_public on public.tavern_rooms(kind) where kind='public';
insert into public.tavern_rooms(kind,name) values('public','Общий чат') on conflict do nothing;
create table if not exists public.tavern_members(room_id uuid references public.tavern_rooms(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,last_read timestamptz not null default now(),muted boolean not null default false,primary key(room_id,user_id));
create table if not exists public.tavern_messages(id uuid primary key default gen_random_uuid(),room_id uuid not null references public.tavern_rooms(id) on delete cascade,user_id uuid not null references public.profiles(id),body text not null default '' check(char_length(body)<=4000),image_path text,reply_id uuid references public.tavern_messages(id) on delete set null,created_at timestamptz not null default now(),edited boolean not null default false,hidden boolean not null default false,check(body<>'' or image_path is not null));
create index if not exists tavern_messages_room_time on public.tavern_messages(room_id,created_at desc);
create index if not exists tavern_messages_user_time on public.tavern_messages(user_id,created_at desc);
create table if not exists public.tavern_blocks(user_id uuid references public.profiles(id) on delete cascade,target_id uuid references public.profiles(id) on delete cascade,primary key(user_id,target_id),check(user_id<>target_id));
create table if not exists public.tavern_reactions(message_id uuid references public.tavern_messages(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,emoji text check(emoji in('👍','❤️','😂')),primary key(message_id,user_id,emoji));
create table if not exists public.tavern_reports(id uuid primary key default gen_random_uuid(),user_id uuid references public.profiles(id),room_id uuid references public.tavern_rooms(id),message_id uuid references public.tavern_messages(id),reason text not null check(char_length(reason) between 1 and 1200),created_at timestamptz not null default now(),reviewed boolean not null default false);
alter table public.tavern_rooms enable row level security;
alter table public.tavern_members enable row level security;
alter table public.tavern_messages enable row level security;
alter table public.tavern_blocks enable row level security;
alter table public.tavern_reactions enable row level security;
alter table public.tavern_reports enable row level security;
revoke all on public.tavern_rooms,public.tavern_members,public.tavern_messages,public.tavern_blocks,public.tavern_reactions,public.tavern_reports from public,anon,authenticated;
create or replace function public.tavern_access(p_room uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.tavern_rooms r where r.id=p_room and (r.kind='public' or exists(select 1 from public.tavern_members m where m.room_id=r.id and m.user_id=auth.uid())));
$$;
revoke all on function public.tavern_access(uuid) from public,anon;
grant execute on function public.tavern_access(uuid) to authenticated;
create or replace function public.tavern_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); result jsonb;
begin
 if me is null then raise exception 'Сначала войди в аккаунт';end if;
 insert into public.tavern_members(room_id,user_id) select id,me from public.tavern_rooms where kind='public' on conflict do nothing;
 select jsonb_build_object('me',(select jsonb_build_object('id',p.public_id,'name',p.nickname,'avatar',p.avatar,'role',public.site_staff_title()) from public.profiles p where p.id=me),
 'blocked',coalesce((select jsonb_agg(p.public_id) from public.tavern_blocks b join public.profiles p on p.id=b.target_id where b.user_id=me),'[]'::jsonb),
 'rooms',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'type',r.kind,'name',case when r.kind='dm' then (select p.nickname from public.tavern_members m join public.profiles p on p.id=m.user_id where m.room_id=r.id and m.user_id<>me limit 1) else r.name end,
 'owner', (select public_id from public.profiles where id=r.owner_id),'lastRead',self.last_read,'muted',self.muted,
 'members',coalesce((select jsonb_agg(jsonb_build_object('id',p.public_id,'name',p.nickname,'avatar',p.avatar,'role',coalesce(s.staff_title,s.role))) from public.tavern_members m join public.profiles p on p.id=m.user_id left join public.site_staff s on s.user_id=p.id where m.room_id=r.id),'[]'::jsonb),
 'unread',(select count(*) from public.tavern_messages msg where msg.room_id=r.id and msg.created_at>self.last_read and msg.user_id<>me and not msg.hidden and (r.kind<>'public' or msg.created_at>now()-interval '7 days') and not exists(select 1 from public.tavern_blocks b where b.user_id=me and b.target_id=msg.user_id)),
 'last',(select jsonb_build_object('text',msg.body,'time',msg.created_at,'image',msg.image_path is not null) from public.tavern_messages msg where msg.room_id=r.id and not msg.hidden and (r.kind<>'public' or msg.created_at>now()-interval '7 days') and not exists(select 1 from public.tavern_blocks b where b.user_id=me and b.target_id=msg.user_id) order by msg.created_at desc limit 1)) order by r.created_at) from public.tavern_rooms r join public.tavern_members self on self.room_id=r.id and self.user_id=me),'[]'::jsonb)) into result;
 return result;
end $$;
create or replace function public.tavern_history(p_room uuid,p_before timestamptz default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.tavern_access(p_room) then raise exception 'Нет доступа к переписке';end if;
 return coalesce((select jsonb_agg(to_jsonb(page) order by page.time,page.id) from (select m.id,p.public_id as "user",p.nickname as name,p.avatar,coalesce(s.staff_title,s.role) as role,m.body as text,m.image_path,m.reply_id as reply,m.created_at as time,m.edited,
 coalesce((select jsonb_object_agg(e.emoji,e.users) from (select x.emoji,jsonb_agg(pr.public_id) users from public.tavern_reactions x join public.profiles pr on pr.id=x.user_id where x.message_id=m.id group by x.emoji)e),'{}'::jsonb) reactions
 from public.tavern_messages m join public.profiles p on p.id=m.user_id left join public.site_staff s on s.user_id=p.id join public.tavern_rooms r on r.id=m.room_id
 where m.room_id=p_room and not m.hidden and (p_before is null or m.created_at<p_before) and (r.kind<>'public' or m.created_at>now()-interval '7 days') and not exists(select 1 from public.tavern_blocks b where b.user_id=auth.uid() and b.target_id=m.user_id)
 order by m.created_at desc,m.id desc limit 60)page),'[]'::jsonb);
end $$;
create or replace function public.tavern_action(p_action text,p_data jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare me uuid:=auth.uid(); room uuid; target uuid; msg public.tavern_messages%rowtype; r public.tavern_rooms%rowtype; ids uuid[]; body text; img text; result uuid; peer uuid;
begin
 if me is null then raise exception 'Сначала войди в аккаунт';end if;
 if p_action='dm' then
  select id into target from public.profiles where public_id=(p_data->>'player')::uuid;
  if target is null or target=me then raise exception 'Выбери другого игрока';end if;
  if exists(select 1 from public.tavern_blocks where (user_id=me and target_id=target) or (user_id=target and target_id=me)) then raise exception 'Переписка недоступна: игрок заблокирован';end if;
  insert into public.tavern_rooms(kind,dm_key) values('dm',least(me,target)::text||':'||greatest(me,target)::text) on conflict(dm_key) do update set dm_key=excluded.dm_key returning id into room;
  insert into public.tavern_members(room_id,user_id) values(room,me),(room,target) on conflict do nothing;
  return jsonb_build_object('room',room);
 elsif p_action='block' then
  select id into target from public.profiles where public_id=(p_data->>'player')::uuid;
  if target is null or target=me then raise exception 'Некорректный игрок';end if;
  if coalesce((p_data->>'blocked')::boolean,true) then insert into public.tavern_blocks values(me,target) on conflict do nothing;else delete from public.tavern_blocks where user_id=me and target_id=target;end if;
  return '{}'::jsonb;
 elsif p_action='create' then
  body:=btrim(p_data->>'name');if char_length(body) not between 1 and 50 then raise exception 'Название: от 1 до 50 символов';end if;
  if (select count(*) from public.tavern_rooms where owner_id=me and kind='group')>=20 then raise exception 'Можно создать до 20 бесед';end if;
  select array_agg(distinct p.id) into ids from jsonb_array_elements_text(p_data->'players') j join public.profiles p on p.public_id=j.value::uuid where p.id<>me and not exists(select 1 from public.tavern_blocks b where (b.user_id=me and b.target_id=p.id) or (b.user_id=p.id and b.target_id=me));
  if coalesce(array_length(ids,1),0) not between 1 and 29 then raise exception 'Выбери от 1 до 29 игроков';end if;
  insert into public.tavern_rooms(kind,name,owner_id) values('group',body,me) returning id into room;
  insert into public.tavern_members(room_id,user_id) select room,x from unnest(array_append(ids,me))x;
  return jsonb_build_object('room',room);
 end if;
 room:=(p_data->>'room')::uuid;
 if not public.tavern_access(room) then raise exception 'Нет доступа к переписке';end if;
 select * into r from public.tavern_rooms where id=room;
 if p_action='read' then update public.tavern_members set last_read=now() where room_id=room and user_id=me;
 elsif p_action='mute' then update public.tavern_members set muted=coalesce((p_data->>'muted')::boolean,false) where room_id=room and user_id=me;
 elsif p_action='send' then
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(me::text,42));
  if exists(select 1 from public.tavern_messages where user_id=me and created_at>now()-interval '1 second') then raise exception 'Подожди секунду перед следующим сообщением';end if;
  if (select count(*) from public.tavern_messages where user_id=me and created_at>now()-interval '1 minute')>=30 then raise exception 'Слишком много сообщений. Подожди минуту';end if;
  if r.kind='dm' and exists(select 1 from public.tavern_members m join public.tavern_blocks b on (b.user_id=me and b.target_id=m.user_id) or (b.target_id=me and b.user_id=m.user_id) where m.room_id=room and m.user_id<>me) then raise exception 'Переписка недоступна: игрок заблокирован';end if;
  body:=btrim(coalesce(p_data->>'text',''));img:=nullif(p_data->>'image','');
  if char_length(body)>4000 or (body='' and img is null) then raise exception 'Пустое или слишком длинное сообщение';end if;
  if img is not null and (split_part(img,'/',1)<>room::text or split_part(img,'/',2)<>me::text or not exists(select 1 from storage.objects where bucket_id='tavern-images' and name=img)) then raise exception 'Скриншот не найден';end if;
  if nullif(p_data->>'reply','') is not null and not exists(select 1 from public.tavern_messages where id=(p_data->>'reply')::uuid and room_id=room and not hidden) then raise exception 'Сообщение для ответа недоступно';end if;
  insert into public.tavern_messages(room_id,user_id,body,image_path,reply_id) values(room,me,body,img,nullif(p_data->>'reply','')::uuid) returning id into result;
  return jsonb_build_object('id',result);
 elsif p_action in('edit','delete','react','report') then
  select * into msg from public.tavern_messages where id=nullif(p_data->>'message','')::uuid and room_id=room;
  if p_action<>'report' and (msg.id is null or msg.hidden) then raise exception 'Сообщение недоступно';end if;
  if p_action in('edit','delete') then
   if msg.user_id<>me then raise exception 'Это чужое сообщение';end if;
   if p_action='delete' then update public.tavern_messages set hidden=true where id=msg.id;
   else body:=btrim(coalesce(p_data->>'text',''));if char_length(body)>4000 or(body='' and msg.image_path is null) then raise exception 'Проверь текст сообщения';end if;update public.tavern_messages set body=body,edited=true where id=msg.id;end if;
  elsif p_action='react' then
   if p_data->>'emoji' not in('👍','❤️','😂') then raise exception 'Недопустимая реакция';end if;
   if exists(select 1 from public.tavern_reactions where message_id=msg.id and user_id=me and emoji=p_data->>'emoji') then delete from public.tavern_reactions where message_id=msg.id and user_id=me and emoji=p_data->>'emoji';else insert into public.tavern_reactions values(msg.id,me,p_data->>'emoji');end if;
  else
   body:=btrim(p_data->>'reason');if char_length(body) not between 1 and 1200 then raise exception 'Укажи причину жалобы';end if;
   if(select count(*) from public.tavern_reports where user_id=me and created_at>now()-interval '1 hour')>=10 then raise exception 'Лимит жалоб за час';end if;
   insert into public.tavern_reports(user_id,room_id,message_id,reason) values(me,room,msg.id,body);
  end if;
 elsif p_action='manage' then
  if r.kind<>'group' or r.owner_id<>me then raise exception 'Только владелец может менять беседу';end if;
  body:=btrim(p_data->>'name');if char_length(body) not between 1 and 50 then raise exception 'Проверь название';end if;
  select array_agg(distinct p.id) into ids from jsonb_array_elements_text(p_data->'players') j join public.profiles p on p.public_id=j.value::uuid where p.id<>me;
  if coalesce(array_length(ids,1),0) not between 1 and 29 then raise exception 'Выбери от 1 до 29 игроков';end if;
  update public.tavern_rooms set name=body where id=room;
  delete from public.tavern_members where room_id=room and user_id<>me and not(user_id=any(ids));
  insert into public.tavern_members(room_id,user_id) select room,x from unnest(ids)x on conflict do nothing;
 elsif p_action='leave' then
  if r.kind<>'group' then raise exception 'Выйти можно только из беседы';end if;
  delete from public.tavern_members where room_id=room and user_id=me;
  if r.owner_id=me then select user_id into peer from public.tavern_members where room_id=room order by user_id limit 1;update public.tavern_rooms set owner_id=peer where id=room;end if;
 else raise exception 'Неизвестное действие';end if;
 return '{}'::jsonb;
end $$;
create or replace function public.tavern_review(p_report uuid default null,p_hide boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare target public.tavern_reports%rowtype;
begin
 perform public.require_site_staff(false);
 if p_report is not null then select * into target from public.tavern_reports where id=p_report; if not found then raise exception 'Жалоба не найдена';end if;
  if p_hide and target.message_id is not null then update public.tavern_messages set hidden=true where id=target.message_id;end if;
  update public.tavern_reports set reviewed=true where id=p_report;
 end if;
 return coalesce((select jsonb_agg(to_jsonb(x)) from(select rep.id,rep.reason,rep.created_at,p.nickname as reporter,a.nickname as author,msg.body as text,msg.image_path,r.name as room from public.tavern_reports rep join public.profiles p on p.id=rep.user_id left join public.tavern_messages msg on msg.id=rep.message_id left join public.profiles a on a.id=msg.user_id join public.tavern_rooms r on r.id=rep.room_id where not rep.reviewed order by rep.created_at desc limit 50)x),'[]'::jsonb);
end $$;
revoke all on function public.tavern_state(),public.tavern_history(uuid,timestamptz),public.tavern_action(text,jsonb),public.tavern_review(uuid,boolean) from public,anon;
grant execute on function public.tavern_state(),public.tavern_history(uuid,timestamptz),public.tavern_action(text,jsonb),public.tavern_review(uuid,boolean) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('tavern-images','tavern-images',false,650000,array['image/webp','image/jpeg','image/png']) on conflict(id) do nothing;
create policy tavern_upload on storage.objects for insert to authenticated with check(bucket_id='tavern-images' and (storage.foldername(name))[2]=auth.uid()::text and exists(select 1 from public.tavern_rooms r where r.id::text=(storage.foldername(name))[1] and public.tavern_access(r.id)));
create policy tavern_image_read on storage.objects for select to authenticated using(bucket_id='tavern-images' and exists(select 1 from public.tavern_messages msg join public.tavern_rooms r on r.id=msg.room_id where msg.image_path=storage.objects.name and not msg.hidden and public.tavern_access(r.id) and(r.kind<>'public' or msg.created_at>now()-interval '7 days')));
create policy tavern_image_remove on storage.objects for delete to authenticated using(bucket_id='tavern-images' and (storage.foldername(name))[2]=auth.uid()::text);
notify pgrst,'reload schema';
commit;
