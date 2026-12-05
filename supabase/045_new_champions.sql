begin;
insert into public.build_champions(id) values ('reksai') on conflict do nothing;
insert into public.matchup_champion_catalog(id,lanes) values ('reksai',array['jungle']) on conflict(id) do nothing;
commit;
