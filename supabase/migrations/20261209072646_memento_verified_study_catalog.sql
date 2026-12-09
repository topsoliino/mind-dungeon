-- Additive, content-bound study catalogue. Existing review requests remain private.
alter table public.question_packs add column added_at timestamptz;
alter table public.question_packs alter column added_at set default now();
alter table memento_release_private.pack_reviews add column catalog_consent boolean not null default false, add column curriculum jsonb;
create function memento_release_private.valid_curriculum(v jsonb) returns boolean language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(v)='object' and v->>'degree' in ('b180','b60','m120','k120') and
 case when coalesce(v->>'semester','') ~ '^[1-6]$' then (v->>'semester')::int <= case when v->>'degree' in ('m120','k120') then 4 else 6 end else false end
 and coalesce(v->>'module_code','') ~ '^PB-[A-Z]$' and length(btrim(coalesce(v->>'module_name',''))) between 1 and 160 and length(btrim(coalesce(v->>'event_name',''))) between 1 and 160,false)
$$;
revoke all on function memento_release_private.valid_curriculum(jsonb) from public,anon,authenticated;
alter table memento_release_private.pack_reviews add constraint review_curriculum_valid check(curriculum is null or memento_release_private.valid_curriculum(curriculum));
-- Only faculty_api can submit and approve. Metadata is required for every new successful approval.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.faculty_api(text,jsonb)'::regprocedure) into def;
 if position('values(uid,target,pack_v,version_v,hash_v,data_v->>''title'',cnt)' in def)=0 or position('set decisions=decisions_v,feedback=msg,state=state_v,' in def)=0 then raise exception 'Unexpected faculty implementation';end if;
 def:=replace(def,'content_hash,title,card_count) values(uid,target,pack_v,version_v,hash_v,data_v->>''title'',cnt)','content_hash,title,card_count,catalog_consent) values(uid,target,pack_v,version_v,hash_v,data_v->>''title'',cnt,coalesce(args->''catalog_consent''=''true''::jsonb,false))');
 def:=replace(def,'update memento_release_private.pack_reviews set decisions=decisions_v,feedback=msg,state=state_v,','if state_v=''approved'' and not memento_release_private.valid_curriculum(args->''curriculum'') then raise exception ''Studiengang, Semester, Modulkürzel, Modulname und Veranstaltung angeben.'' using errcode=''22023'';end if;
  update memento_release_private.pack_reviews set curriculum=case when state_v=''approved'' then args->''curriculum'' else curriculum end,decisions=decisions_v,feedback=msg,state=state_v,');
 def:=replace(def,'''pack'',data_v,''decisions''','''pack'',data_v,''catalog_consent'',rr.catalog_consent,''curriculum'',rr.curriculum,''decisions''');
 execute def;
end$$;
create view memento_release_private.study_catalog with (security_invoker=true) as
 select r.id,r.title,r.card_count,r.curriculum,r.decided_at,f.display_name,f.institution,q.blob_hash,q.logical_bytes
 from memento_release_private.pack_reviews r
 join memento_release_private.faculty f on f.user_id=r.reviewer_id and f.state='approved'
 join public.question_packs q on q.user_id=r.owner_id and q.pack_id=r.pack_id and q.content_version=r.version and q.blob_hash=r.content_hash
 where r.state='approved' and r.catalog_consent and r.curriculum is not null;
revoke all on memento_release_private.study_catalog from public,anon,authenticated;
create function memento_release_private.catalog_api(operation text,args jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); outv jsonb; p jsonb; h text; dest text; rid uuid; off integer;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null) then raise exception 'Bestätigtes Konto erforderlich.' using errcode='42501';end if;
 if jsonb_typeof(args) is distinct from 'object' or octet_length(args::text)>4096 then raise exception 'Ungültige Anfrage.' using errcode='22023';end if;
 if operation='list' then
 off:=coalesce((args->>'offset')::integer,0);if off not between 0 and 10000 then raise exception 'Ungültige Seite.' using errcode='22023';end if;
 select coalesce(jsonb_agg(to_jsonb(x)-'blob_hash'),'[]'::jsonb) into outv from (select * from memento_release_private.study_catalog order by curriculum->>'degree',(curriculum->>'semester')::int,curriculum->>'module_code',curriculum->>'event_name',title,id limit 100 offset off) x;
 perform memento_release_private.charge_download(uid,outv);return outv;
 elsif operation='properties' then
 select coalesce(jsonb_agg(jsonb_build_object('pack_id',pack_id,'added_at',added_at,'bytes',logical_bytes)),'[]'::jsonb) into outv from public.question_packs where user_id=uid;
 perform memento_release_private.charge_download(uid,outv);return outv;
 elsif operation='import' then
 rid:=(args->>'id')::uuid;dest:='verified-'||rid::text;
 perform pg_advisory_xact_lock(741028551);
 select c.blob_hash,b.content||jsonb_build_object('packId',dest) into h,p from memento_release_private.study_catalog c join memento_release_private.pack_blobs b on b.content_hash=c.blob_hash where c.id=rid;
 if not found then raise exception 'Freigabe nicht mehr verfügbar.' using errcode='42501';end if;
 if exists(select 1 from public.question_packs where user_id=uid and pack_id=dest and blob_hash is distinct from h) then raise exception 'Ein eigenes Paket mit dieser ID existiert bereits.' using errcode='PT409';end if;
 if not exists(select 1 from public.question_packs where user_id=uid and pack_id=dest) then perform memento_release_private.put_pack(dest,p);end if;
 return jsonb_build_object('pack_id',dest);
 else raise exception 'Unbekannte Katalogaktion.' using errcode='22023';end if;
end$$;
revoke all on function memento_release_private.catalog_api(text,jsonb) from public,anon,authenticated;
grant execute on function memento_release_private.catalog_api(text,jsonb) to authenticated;
create function public.memento_catalog(operation text,args jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$select memento_release_private.catalog_api(operation,args)$$;
revoke all on function public.memento_catalog(text,jsonb) from public,anon,authenticated;
grant execute on function public.memento_catalog(text,jsonb) to authenticated;
notify pgrst,'reload schema';
