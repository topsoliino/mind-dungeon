-- Original hashes are historical fingerprints after publication; only checked versions are retained permanently.
alter table memento_release_private.community_packs drop constraint community_packs_source_hash_fkey;
create function memento_release_private.community_gc(h text) returns void language plpgsql security definer set search_path='' as $$
begin
 if h is null then return;end if;
 perform pg_advisory_xact_lock(741028551);
 delete from memento_release_private.pack_blobs b where b.content_hash=h
 and not exists(select 1 from public.question_packs q where q.blob_hash=h)
 and not exists(select 1 from memento_release_private.community_packs cp where cp.published_hash=h or (cp.published_hash is null and cp.source_hash=h))
 and not exists(select 1 from memento_release_private.community_versions cv where cv.blob_hash=h);
end$$;
revoke all on function memento_release_private.community_gc(text) from public,anon,authenticated;
create or replace function memento_release_private.gc_pack_blob() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' then if new.blob_hash is not distinct from old.blob_hash then return null;end if;end if;
 perform memento_release_private.community_gc(old.blob_hash);return null;
end$$;
create or replace function memento_release_private.community_account_cleanup() returns trigger language plpgsql security definer set search_path='' as $$
declare h text;
begin
 perform pg_advisory_xact_lock(741028551);
 for h in delete from memento_release_private.community_packs where submitter=old.id and published_hash is null returning source_hash loop perform memento_release_private.community_gc(h);end loop;
 return old;
end$$;
-- Validate full structure, including stable category references, before entering a review.
create function memento_release_private.community_pack_ok(p jsonb) returns boolean language plpgsql immutable set search_path='' as $$
begin
 if jsonb_typeof(p) is distinct from 'object' or jsonb_typeof(p->'title') is distinct from 'string' or length(btrim(p->>'title')) not between 1 and 200 or jsonb_typeof(p->'categories') is distinct from 'array' or jsonb_typeof(p->'questions') is distinct from 'array' then return false;end if;
 if jsonb_array_length(p->'questions') not between 1 and 3000 or jsonb_array_length(p->'categories')=0 then return false;end if;
 if exists(select 1 from jsonb_array_elements(p->'categories') c where jsonb_typeof(c->'id') is distinct from 'string' or length(btrim(c->>'id'))=0 or jsonb_typeof(c->'title') is distinct from 'string' or length(btrim(c->>'title'))=0 or jsonb_typeof(c->'subcategories') is distinct from 'array') then return false;end if;
 if (select count(distinct c->>'id') from jsonb_array_elements(p->'categories') c)<>jsonb_array_length(p->'categories') then return false;end if;
 if exists(select 1 from jsonb_array_elements(p->'categories') c where (select count(distinct s->>'id') from jsonb_array_elements(c->'subcategories') s)<>jsonb_array_length(c->'subcategories') or exists(select 1 from jsonb_array_elements(c->'subcategories') s where jsonb_typeof(s->'id') is distinct from 'string' or length(btrim(s->>'id'))=0 or jsonb_typeof(s->'title') is distinct from 'string' or length(btrim(s->>'title'))=0)) then return false;end if;
 if (select count(distinct btrim(q->>'id')) from jsonb_array_elements(p->'questions') q)<>jsonb_array_length(p->'questions') then return false;end if;
 return not exists(select 1 from jsonb_array_elements(p->'questions') q where not memento_release_private.community_card_ok(q)
 or jsonb_typeof(q->'id') is distinct from 'string' or jsonb_typeof(q->'prompt') is distinct from 'string' or q->>'id'<>btrim(q->>'id') or q->>'id' in ('__proto__','constructor','prototype','toString','valueOf','hasOwnProperty','isPrototypeOf','propertyIsEnumerable','toLocaleString','__defineGetter__','__defineSetter__','__lookupGetter__','__lookupSetter__')
 or not exists(select 1 from jsonb_array_elements(p->'categories') c cross join lateral jsonb_array_elements(c->'subcategories') s where c->>'id'=q->>'categoryId' and s->>'id'=q->>'subcategoryId')
 or (q->>'type'='short-text' and exists(select 1 from jsonb_array_elements(q->'criteria') c where c?'keywords' and exists(select 1 from jsonb_array_elements(c->'keywords') k where jsonb_typeof(k)<>'string' or length(btrim(k#>>'{}'))=0))));
exception when others then return false;
end$$;
revoke all on function memento_release_private.community_pack_ok(jsonb) from public,anon,authenticated;
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.community_api(text,jsonb)'::regprocedure) into def;
 def:=replace(def,'if (select count(distinct x->>''id'') from jsonb_array_elements(p->''questions'') x)<>jsonb_array_length(p->''questions'') or exists(select 1 from jsonb_array_elements(p->''questions'') x where not memento_release_private.community_card_ok(x)) then','if not memento_release_private.community_pack_ok(p) then');
 def:=replace(def,'delete from memento_release_private.pack_blobs b where b.content_hash=c.source_hash and not exists(select 1 from public.question_packs q where q.blob_hash=b.content_hash) and not exists(select 1 from memento_release_private.community_packs cp where cp.source_hash=b.content_hash or cp.published_hash=b.content_hash) and not exists(select 1 from memento_release_private.community_versions cv where cv.blob_hash=b.content_hash);','perform memento_release_private.community_gc(c.source_hash);');
 def:=replace(def,'p:=jsonb_set(p,''{questions}'',kept);if octet_length(p::text)>5242700 then','p:=jsonb_set(p,''{questions}'',kept);if not memento_release_private.community_pack_ok(p) then raise exception ''Ungültige geprüfte Fassung.'' using errcode=''22023'';end if;if octet_length(p::text)>5242700 then');
 def:=replace(def,'-- A registered original is already quota-exempt if identical. Corrected copies stay independent.','perform memento_release_private.community_gc(c.source_hash);
 delete from memento_release_private.community_checks where catalog_id=rid and revision=c.revision;
 -- A registered original is already quota-exempt if identical. Corrected copies stay independent.');
 def:=replace(def,'order by created_at limit 200) x)','order by case when stage in (''queued'',''moderating'',''reviewing'',''invited'') then 0 else 1 end,created_at limit 200) x)');
 execute def;
end$$;
-- Friends see all published versions directly in "all" mode, verified-only still respects privacy.
create or replace function memento_release_private.friend_library_rows(target uuid default null) returns table(owner uuid,pack_id text,title text,card_count integer,verified_id uuid) language sql stable security definer set search_path='' as $$
 select q.user_id,q.pack_id,b.content->>'title',jsonb_array_length(b.content->'questions'),cert.id
 from public.question_packs q join public.memento_social_profiles s on s.user_id=q.user_id
 join memento_release_private.pack_blobs b on b.content_hash=q.blob_hash
 left join lateral (
 select x.id from (
 select c.id,c.decided_at as stamp,1 as priority from memento_release_private.study_catalog c where c.blob_hash=q.blob_hash
 union all select v.id,v.created_at,0 from memento_release_private.community_versions v where v.blob_hash=q.blob_hash and v.status='registered' and s.library_visibility='all'
 ) x order by x.priority desc,x.stamp desc,x.id limit 1
 ) cert on true
 where auth.uid() is not null and q.user_id<>auth.uid() and (target is null or q.user_id=target)
 and memento_release_private.friend_pair(auth.uid(),q.user_id)
 and (cert.id is not null or (s.library_visibility='all' and q.pack_id<>'kvt3-konfrontationsverfahren' and q.pack_id not like 'shared-%' and q.pack_id not like 'verified-%'))
$$;
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.friend_library_api(text,jsonb)'::regprocedure) into def;
 if position('select * from memento_release_private.friend_library_rows(target) order by title,owner,pack_id limit 500' in def)=0 then raise exception 'Unexpected friend library';end if;
 execute replace(def,'select * from memento_release_private.friend_library_rows(target) order by title,owner,pack_id limit 500','select r.*,case when r.verified_id is null then ''private'' else coalesce((select case when v.status=''verified'' then ''verified'' when cp.stage=''reviewing'' and cp.published_hash=v.blob_hash then ''reviewing'' else ''registered'' end from memento_release_private.community_versions v join memento_release_private.community_packs cp on cp.id=v.catalog_id where v.id=r.verified_id),''verified'') end as catalog_status from memento_release_private.friend_library_rows(target) r order by title,owner,pack_id limit 500');
end$$;
notify pgrst,'reload schema';