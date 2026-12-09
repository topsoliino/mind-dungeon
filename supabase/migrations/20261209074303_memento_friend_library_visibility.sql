-- Global friend library preferences. Never expose package content through discovery.
alter table public.memento_social_profiles add column library_visibility text not null default 'verified' check(library_visibility in ('verified','all'));
create function memento_release_private.friend_library_rows(target uuid default null) returns table(owner uuid,pack_id text,title text,card_count integer,verified_id uuid) language sql stable security definer set search_path='' as $$
 select q.user_id,q.pack_id,b.content->>'title',jsonb_array_length(b.content->'questions'),cert.id
 from public.question_packs q join public.memento_social_profiles s on s.user_id=q.user_id
 join memento_release_private.pack_blobs b on b.content_hash=q.blob_hash
 left join lateral (select c.id from memento_release_private.study_catalog c where c.blob_hash=q.blob_hash order by c.decided_at desc,c.id limit 1) cert on true
 where auth.uid() is not null and q.user_id<>auth.uid() and (target is null or q.user_id=target)
 and memento_release_private.friend_pair(auth.uid(),q.user_id)
 and (cert.id is not null or (s.library_visibility='all' and q.pack_id<>'kvt3-konfrontationsverfahren' and q.pack_id not like 'shared-%' and q.pack_id not like 'verified-%'))
$$;
revoke all on function memento_release_private.friend_library_rows(uuid) from public,anon,authenticated;
-- Legacy catalog access obeys the new global choice, too.
create function memento_release_private.legacy_catalog_visible(target uuid,source_pack text) returns boolean language sql stable security definer set search_path='' as $$
 select target=auth.uid() or exists(select 1 from memento_release_private.friend_library_rows(target) r where r.pack_id=source_pack)
$$;
revoke all on function memento_release_private.legacy_catalog_visible(uuid,text) from public,anon,authenticated;
grant execute on function memento_release_private.legacy_catalog_visible(uuid,text) to authenticated;
alter policy catalog_select on public.memento_pack_catalog using (memento_release_private.legacy_catalog_visible(owner,pack_id));
create function memento_release_private.friend_library_api(operation text,args jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();target uuid;v text;outv jsonb;row_v record;source text;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null) then raise exception 'Bestätigtes Konto erforderlich.' using errcode='42501';end if;
 if jsonb_typeof(args) is distinct from 'object' or octet_length(args::text)>4096 then raise exception 'Ungültige Anfrage.' using errcode='22023';end if;
 if operation='visibility' then
 v:=args->>'mode';if v is null then select library_visibility into v from public.memento_social_profiles where user_id=uid;return jsonb_build_object('mode',coalesce(v,'verified'),'enabled',found);end if;
 if v not in ('verified','all') then raise exception 'Ungültige Sichtbarkeit.' using errcode='22023';end if;
 update public.memento_social_profiles set library_visibility=v where user_id=uid;
 if not found then raise exception 'Freunde zuerst aktivieren.' using errcode='42501';end if;
 return jsonb_build_object('mode',v,'enabled',true);
 elsif operation='list' then
 target:=(args->>'friend_id')::uuid;
 if target is not null and not memento_release_private.friend_pair(uid,target) then raise exception 'Keine bestätigte Freundschaft.' using errcode='42501';end if;
 select coalesce(jsonb_agg(x),'[]'::jsonb) into outv from (select * from memento_release_private.friend_library_rows(target) order by title,owner,pack_id limit 500) x;
 perform memento_release_private.charge_download(uid,outv);return outv;
 elsif operation='request' then
 target:=(args->>'friend_id')::uuid;source:=args->>'pack_id';
 if target is null or source is null then raise exception 'Paket fehlt.' using errcode='22023';end if;
 select * into row_v from memento_release_private.friend_library_rows(target) r where r.pack_id=source;
 if not found then raise exception 'Paket nicht mehr sichtbar.' using errcode='42501';end if;
 if row_v.verified_id is not null then raise exception 'Verifiziertes Paket direkt übernehmen.' using errcode='22023';end if;
 if not exists(select 1 from public.memento_pack_exchange where sender=uid and recipient=target and kind='request' and pack_id=source) then
 insert into public.memento_pack_exchange(sender,recipient,kind,pack_id,title) values(uid,target,'request',source,row_v.title);
 end if;
 return '{"ok":true}'::jsonb;
 else raise exception 'Unbekannte Aktion.' using errcode='22023';end if;
end$$;
revoke all on function memento_release_private.friend_library_api(text,jsonb) from public,anon,authenticated;
grant execute on function memento_release_private.friend_library_api(text,jsonb) to authenticated;
create function public.memento_friend_library(operation text,args jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$select memento_release_private.friend_library_api(operation,args)$$;
revoke all on function public.memento_friend_library(text,jsonb) from public,anon,authenticated;
grant execute on function public.memento_friend_library(text,jsonb) to authenticated;
notify pgrst,'reload schema';