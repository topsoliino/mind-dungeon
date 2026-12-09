-- Preserve all logical package content, per-user IDs and versions; move payloads into a private content-addressed store.
lock table public.question_packs in access exclusive mode;
create table memento_release_private.pack_blobs(
 content_hash text primary key check(length(content_hash)=64),
 content jsonb not null check(jsonb_typeof(content)='object' and not (content ? 'packId')),
 content_bytes bigint generated always as (octet_length(content::text)) stored
);
alter table memento_release_private.pack_blobs enable row level security;
revoke all on memento_release_private.pack_blobs from public,anon,authenticated;
alter table public.question_packs add column blob_hash text references memento_release_private.pack_blobs(content_hash),add column logical_bytes bigint not null default 0;
create index question_packs_blob_ref_idx on public.question_packs(blob_hash);
alter table public.question_packs alter column content_version drop expression;
create function memento_release_private.pack_hash(data jsonb) returns text language sql immutable strict set search_path='' as $$select encode(sha256(convert_to((data-'packId')::text,'UTF8')),'hex')$$;
revoke all on function memento_release_private.pack_hash(jsonb) from public,anon,authenticated;
insert into memento_release_private.pack_blobs(content_hash,content)
select distinct memento_release_private.pack_hash(data),data-'packId' from public.question_packs where data is not null;
alter table public.question_packs disable trigger memento_pack_quota;
update public.question_packs set blob_hash=memento_release_private.pack_hash(data),logical_bytes=octet_length(data::text) where data is not null;
-- Exact reconstruction checked before clearing the redundant inline payload; transaction aborts on mismatch.
do $$begin
 if exists(select 1 from public.question_packs p left join memento_release_private.pack_blobs b on b.content_hash=p.blob_hash where p.data is not null and (b.content is null or p.data is distinct from b.content||jsonb_build_object('packId',p.pack_id) or p.content_version is distinct from md5(p.data::text))) then raise exception 'Package reconstruction mismatch';end if;
end$$;
update public.question_packs set data=null where blob_hash is not null;
create view memento_release_private.pack_contents with (security_invoker=true) as
 select p.user_id,p.pack_id,b.content||jsonb_build_object('packId',p.pack_id) as data,p.content_version
 from public.question_packs p join memento_release_private.pack_blobs b on b.content_hash=p.blob_hash;
revoke all on memento_release_private.pack_contents from public,anon,authenticated;
-- All current readers keep their existing authorization, quota, version and review checks.
do $$declare f record; def text; n integer:=0;begin
 for f in select p.oid,p.proname from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='memento_release_private' and p.proname in ('catalog_ok','faculty_api','make_offer','offer_ok','read_data','record_ranked') loop
  def:=pg_get_functiondef(f.oid);
  if position('public.question_packs' in def)=0 then raise exception 'Unexpected reader: %',f.proname;end if;
  execute replace(def,'public.question_packs','memento_release_private.pack_contents');n:=n+1;
 end loop;
 if n<>6 then raise exception 'Expected six package readers, found %',n;end if;
end$$;
create or replace function memento_release_private.limit_pack() returns trigger language plpgsql security definer set search_path='' as $$
declare bytes bigint; n bigint; h text; body jsonb;
begin
 if auth.uid() is distinct from new.user_id or auth.uid() is null then raise exception 'not authorized' using errcode='42501';end if;
 if jsonb_typeof(new.data) is distinct from 'object' or new.data->>'packId' is distinct from new.pack_id or jsonb_typeof(new.data->'questions') is distinct from 'array' then raise exception 'Ungültiges Fragenpaket.' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,8191));
 perform memento_release_private.write_budget('pack_day',30,true);
 select coalesce(sum(logical_bytes),0),count(*) into bytes,n from public.question_packs where user_id=new.user_id and pack_id<>new.pack_id and blob_hash is not null;
 new.logical_bytes:=octet_length(new.data::text);
 if new.logical_bytes>5242880 or bytes+new.logical_bytes>15728640 or n>=20 or jsonb_array_length(new.data->'questions') not between 1 and 3000 then raise exception 'Paketlimit: 5 MB je Paket, 15 MB und 20 Pakete insgesamt, 3000 Karten je Paket.' using errcode='PT413';end if;
 h:=memento_release_private.pack_hash(new.data);body:=new.data-'packId';
 insert into memento_release_private.pack_blobs(content_hash,content) values(h,body) on conflict(content_hash) do nothing;
 if not exists(select 1 from memento_release_private.pack_blobs where content_hash=h and content=body) then raise exception 'Inhaltsprüfung fehlgeschlagen.';end if;
 new.blob_hash:=h;new.content_version:=md5(new.data::text);new.data:=null;return new;
end $$;
create or replace function memento_release_private.put_pack(source_pack text,package jsonb) returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null or not exists(select 1 from auth.users where id=uid) then raise exception 'not authenticated' using errcode='42501';end if;
 -- Package writes are rare; serialize content mutation with orphan cleanup, not learning answers.
 perform pg_advisory_xact_lock(741028551);
 perform pg_advisory_xact_lock(hashtextextended(uid::text,8191));
 update public.question_packs set data=package where user_id=uid and pack_id=source_pack;
 if not found then insert into public.question_packs(user_id,pack_id,data) values(uid,source_pack,package);end if;
end $$;
alter table public.question_packs enable trigger memento_pack_quota;
-- Retain a blob until its last library reference is removed. Existing exchange snapshots remain independent.
create function memento_release_private.gc_pack_blob() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.blob_hash is null then return null;end if;
 if tg_op='UPDATE' then if new.blob_hash is not distinct from old.blob_hash then return null;end if;end if;
 perform pg_advisory_xact_lock(741028551);
 delete from memento_release_private.pack_blobs b where b.content_hash=old.blob_hash and not exists(select 1 from public.question_packs p where p.blob_hash=b.content_hash);
 return null;
end $$;
revoke all on function memento_release_private.gc_pack_blob() from public,anon,authenticated;
create trigger memento_pack_blob_gc after update of blob_hash or delete on public.question_packs for each row execute function memento_release_private.gc_pack_blob();
-- Single metered bootstrap response, preserving separate getSave/getPacks for existing clients.
create function memento_release_private.bootstrap() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); outv jsonb;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid) then raise exception 'not authenticated' using errcode='42501';end if;
 select jsonb_build_object('save',(select to_jsonb(s) from public.memento_saves s where user_id=uid),'packs',coalesce((select jsonb_agg(jsonb_build_object('pack_id',pack_id,'content_version',content_version) order by pack_id) from public.question_packs where user_id=uid and blob_hash is not null),'[]'::jsonb)) into outv;
 perform memento_release_private.charge_download(uid,outv);return outv;
end $$;
revoke all on function memento_release_private.bootstrap() from public,anon,authenticated;
grant execute on function memento_release_private.bootstrap() to authenticated;
create function public.memento_bootstrap() returns jsonb language sql security invoker set search_path='' as $$select memento_release_private.bootstrap()$$;
revoke all on function public.memento_bootstrap() from public,anon,authenticated;
grant execute on function public.memento_bootstrap() to authenticated;
-- Avoid rewriting the league row on every non-ranking profile save; retain all synchronization behavior.
create or replace function memento_motivation_private.league_save_score() returns trigger language plpgsql security definer set search_path='' as $$
declare w date:=(date_trunc('week',now() at time zone 'Europe/Berlin'))::date; a text; vscore bigint;
begin
 if auth.uid() is not null and auth.uid() is distinct from new.user_id then raise exception 'not authorized' using errcode='42501';end if;
 if tg_op='INSERT' then
  a:=case when new.progress#>>'{profileAppearance,kind}'='avatar' and new.progress#>>'{profileAppearance,id}' in ('pawlow','minerva','amy','finn','milo','luna') then new.progress#>>'{profileAppearance,id}' else 'pawlow' end;
  update public.memento_social_profiles set display_name=new.name,avatar=a where user_id=new.user_id and (display_name is distinct from new.name or avatar is distinct from a);
 elsif new.name is distinct from old.name or new.progress->'profileAppearance' is distinct from old.progress->'profileAppearance' then
  a:=case when new.progress#>>'{profileAppearance,kind}'='avatar' and new.progress#>>'{profileAppearance,id}' in ('pawlow','minerva','amy','finn','milo','luna') then new.progress#>>'{profileAppearance,id}' else 'pawlow' end;
  update public.memento_social_profiles set display_name=new.name,avatar=a where user_id=new.user_id and (display_name is distinct from new.name or avatar is distinct from a);
 end if;
 if exists(select 1 from public.memento_league where user_id=new.user_id) then
  vscore:=memento_release_private.rank_week(new.user_id,w);
  update public.memento_league set week_start=w,score=vscore,photo=memento_motivation_private.league_photo(new.progress,share_photo)
  where user_id=new.user_id and (week_start is distinct from w or score is distinct from vscore or photo is distinct from memento_motivation_private.league_photo(new.progress,share_photo));
 end if;return new;
end $$;
-- Read-only operator dashboard, no individual learning records or credentials.
create function memento_release_private.capacity_metrics() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); d date:=(now() at time zone 'Europe/Berlin')::date; m date:=date_trunc('month',d)::date; outv jsonb;
begin
 if uid is null or not exists(select 1 from memento_release_private.review_owner where user_id=uid) then raise exception 'Nur Betreiber.' using errcode='42501';end if;
 perform memento_release_private.write_budget('capacity_monitor',12);
 select jsonb_build_object('measured_at',clock_timestamp(),'accounts',(select count(*) from auth.users),'signins_30d',(select count(*) from auth.users where last_sign_in_at>=now()-interval '30 days'),'learners_today',(select count(*) from memento_release_private.rank_days where day=d and answers>0),'learners_30d',(select count(distinct user_id) from memento_release_private.rank_days where day>=d-29 and answers>0),'answers_today',(select coalesce(sum(answers),0) from memento_release_private.rank_days where day=d),'database_bytes',pg_database_size(current_database()),'pack_refs',(select count(*) from public.question_packs where blob_hash is not null),'unique_packs',(select count(*) from memento_release_private.pack_blobs),'logical_pack_bytes',(select coalesce(sum(logical_bytes),0) from public.question_packs),'unique_pack_bytes',(select coalesce(sum(content_bytes),0) from memento_release_private.pack_blobs),'metered_month_bytes',(select coalesce(sum(bytes),0) from memento_release_private.download_global where month=m),'metered_today_calls',(select coalesce(sum(calls),0) from memento_release_private.download_usage where period=d and kind='day'),'connections',(select count(*) from pg_stat_activity where backend_type='client backend'),'active_connections',(select count(*) from pg_stat_activity where backend_type='client backend' and state='active'),'max_connections',current_setting('max_connections')::integer) into outv;
 perform memento_release_private.charge_download(uid,outv);return outv;
end $$;
revoke all on function memento_release_private.capacity_metrics() from public,anon,authenticated;
grant execute on function memento_release_private.capacity_metrics() to authenticated;
create function public.memento_capacity() returns jsonb language sql security invoker set search_path='' as $$select memento_release_private.capacity_metrics()$$;
revoke all on function public.memento_capacity() from public,anon,authenticated;
grant execute on function public.memento_capacity() to authenticated;
notify pgrst,'reload schema';
