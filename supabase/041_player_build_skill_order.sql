begin;
alter table public.player_builds add column if not exists skill_order smallint[] not null default '{}';

create or replace function public.validate_build_skill_order() returns trigger
language plpgsql security definer set search_path='' as $$
declare ranks integer[] := array[0,0,0,0]; skill integer; level integer;
begin
 if cardinality(new.skill_order)=0 then return new; end if;
 if cardinality(new.skill_order)<>15 or array_ndims(new.skill_order)<>1 or array_lower(new.skill_order,1)<>1 then
  raise exception 'Choose skills for all 15 levels';
 end if;
 for level in 1..15 loop
  skill:=new.skill_order[level];
  if skill is null or skill<1 or skill>4 or (new.champion_id='jayce' and skill=4) then raise exception 'Invalid skill'; end if;
  ranks[skill]:=ranks[skill]+1;
  if skill=4 then
   if ranks[skill]>3 or level<1+ranks[skill]*4 then raise exception 'Ultimate rank unavailable'; end if;
  elsif ranks[skill]>(case when new.champion_id='jayce' then 5 else 4 end) or level<ranks[skill]*2-1 then
   raise exception 'Skill rank unavailable';
  end if;
 end loop;
 return new;
end $$;
revoke all on function public.validate_build_skill_order() from public,anon,authenticated;
drop trigger if exists validate_build_skill_order on public.player_builds;
create trigger validate_build_skill_order before insert or update of skill_order,champion_id on public.player_builds
for each row execute function public.validate_build_skill_order();

-- Append the new column without changing existing visibility rules or grants.
create or replace view public.visible_player_builds with(security_barrier=true) as
select * from public.player_builds where not moderation_hidden;

-- Preserve current pagination, privacy, staff notes and other API behavior.
do $$
declare signature text; definition text; original text;
begin
 foreach signature in array array[
  'public.list_community_builds(text,text,text,integer)',
  'public.public_player_builds(uuid,integer)',
  'public.my_saved_builds(integer)'
 ] loop
  select pg_get_functiondef(signature::regprocedure) into original;
  if position('skill_order' in original)>0 then continue; end if;
  definition:=original;
  if signature like '%list_community_builds%' then
   definition:=replace(definition,'b.items,b.runes,b.spells','b.items,b.runes,b.spells,b.skill_order');
   definition:=replace(definition,'''runes'',runes','''skill_order'',skill_order,''runes'',runes');
  elsif signature like '%public_player_builds%' then
   definition:=replace(definition,'''runes'',runes','''skill_order'',skill_order,''runes'',runes');
  else
   definition:=replace(definition,'b.items,b.runes,b.spells','b.items,b.runes,b.spells,b.skill_order');
  end if;
  if definition=original or position('skill_order' in definition)=0 then
   raise exception 'Skill order API update requires inspection: %',signature;
  end if;
  execute definition;
 end loop;
end $$;
commit;
