-- Restrict active submissions and make unpublished drafts withdrawable. Keep every published version.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.community_api(text,jsonb)'::regprocedure) into def;
 def:=replace(def,'if operation=''overview'' then','if operation=''role_status'' then
 outv:=jsonb_build_object(''role'',role_v);
 elsif operation=''overview'' then');
 def:=replace(def,'select blob_hash into h from public.question_packs where user_id=uid and pack_id=args->>''pack_id'';','if (select count(*) from memento_release_private.community_packs where submitter=uid and stage in (''queued'',''moderating''))>=5 then raise exception ''Maximal fünf laufende Registrierungsanträge.'' using errcode=''PT429'';end if;
 select blob_hash into h from public.question_packs where user_id=uid and pack_id=args->>''pack_id'';');
 def:=replace(def,'if operation=''claim'' then','if operation=''withdraw'' then
 if c.submitter is distinct from uid or c.stage not in (''queued'',''moderating'') then raise exception ''Nur unveröffentlichte eigene Anträge zurückziehen.'' using errcode=''42501'';end if;
 delete from memento_release_private.community_packs where id=rid;
 delete from memento_release_private.pack_blobs b where b.content_hash=c.source_hash and not exists(select 1 from public.question_packs q where q.blob_hash=b.content_hash) and not exists(select 1 from memento_release_private.community_packs cp where cp.source_hash=b.content_hash or cp.published_hash=b.content_hash) and not exists(select 1 from memento_release_private.community_versions cv where cv.blob_hash=b.content_hash);
 return ''{"ok":true}''::jsonb;
 elsif operation=''adopt'' then
 if c.submitter is distinct from uid or c.published_hash is null then raise exception ''Keine eigene veröffentlichte Fassung.'' using errcode=''42501'';end if;
 if not exists(select 1 from public.question_packs where user_id=uid and pack_id=c.source_id and blob_hash=c.source_hash) then raise exception ''Dein Original wurde verändert oder entfernt. Bitte Katalogfassung separat übernehmen.'' using errcode=''PT409'';end if;
 select content||jsonb_build_object(''packId'',c.source_id) into p from memento_release_private.pack_blobs where content_hash=c.published_hash;
 perform memento_release_private.put_pack(c.source_id,p);return jsonb_build_object(''pack_id'',c.source_id);
 elsif operation=''claim'' then');
 execute def;
end$$;
-- Delete unpublished requests on account deletion; published records are independent.
create function memento_release_private.community_account_cleanup() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(741028551);
 delete from memento_release_private.community_packs where submitter=old.id and published_hash is null;
 return old;
end$$;
revoke all on function memento_release_private.community_account_cleanup() from public,anon,authenticated;
create trigger community_unpublished_account_cleanup before delete on auth.users for each row execute function memento_release_private.community_account_cleanup();
-- Registered catalog versions can be directly imported using the same stable ID as verified versions.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.catalog_api(text,jsonb)'::regprocedure) into def;
 def:=replace(def,'if not found then raise exception ''Freigabe nicht mehr verfügbar.'' using errcode=''42501'';end if;','if not found then
 select v.blob_hash,b.content||jsonb_build_object(''packId'',dest) into h,p from memento_release_private.community_versions v join memento_release_private.pack_blobs b on b.content_hash=v.blob_hash where v.id=rid;
 if not found then raise exception ''Freigabe nicht mehr verfügbar.'' using errcode=''42501'';end if;
 end if;');
 execute def;
end$$;
-- Public catalogue copies cannot masquerade as another published version.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.limit_pack()'::regprocedure) into def;
 def:=replace(def,'shared:=exists','if new.pack_id like ''verified-%'' and not exists(select 1 from memento_release_private.community_versions v where ''verified-''||v.id::text=new.pack_id and v.blob_hash=h) and not exists(select 1 from memento_release_private.study_catalog v where ''verified-''||v.id::text=new.pack_id and v.blob_hash=h) then raise exception ''Katalog-ID ist reserviert.'' using errcode=''22023'';end if;
 shared:=exists');
 execute def;
end$$;
notify pgrst,'reload schema';