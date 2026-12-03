begin;
-- Storage policies call a checked helper rather than reading revoked tables.
create or replace function public.tavern_image_access(p_path text,p_upload boolean default false) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and case when p_upload then split_part(p_path,'/',2)=auth.uid()::text and exists(select 1 from public.tavern_rooms r where r.id::text=split_part(p_path,'/',1) and public.tavern_access(r.id)) else exists(select 1 from public.tavern_messages msg join public.tavern_rooms r on r.id=msg.room_id where msg.image_path=p_path and not msg.hidden and (public.tavern_access(r.id) or (public.site_staff_role() is not null and exists(select 1 from public.tavern_reports rep where rep.message_id=msg.id and not rep.reviewed))) and(r.kind<>'public' or msg.created_at>now()-interval '7 days')) end;
$$;
revoke all on function public.tavern_image_access(text,boolean) from public,anon;
grant execute on function public.tavern_image_access(text,boolean) to authenticated;
alter policy tavern_upload on storage.objects with check(bucket_id='tavern-images' and public.tavern_image_access(name,true));
alter policy tavern_image_read on storage.objects using(bucket_id='tavern-images' and public.tavern_image_access(name,false));
notify pgrst,'reload schema';
commit;
