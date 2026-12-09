create table memento_release_private.community_roles(user_id uuid primary key references auth.users(id) on delete cascade,role text not null check(role in ('admin','moderator','teacher')),granted_at timestamptz not null default now());
create table memento_release_private.community_packs(
 id uuid primary key default gen_random_uuid(),submitter uuid references auth.users(id) on delete set null,source_id text not null,
 source_hash text not null references memento_release_private.pack_blobs(content_hash),
 published_hash text references memento_release_private.pack_blobs(content_hash),
 title text not null,stage text not null default 'queued' check(stage in ('queued','moderating','registered','invited','reviewing','verified')),
 moderator uuid references auth.users(id) on delete set null,teacher uuid references auth.users(id) on delete set null,
 curriculum jsonb,revision integer not null default 1,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 check(curriculum is null or memento_release_private.valid_curriculum(curriculum)),unique(submitter,source_id,source_hash));
create table memento_release_private.community_versions(
 id uuid primary key default gen_random_uuid(),catalog_id uuid not null references memento_release_private.community_packs(id),
 blob_hash text not null references memento_release_private.pack_blobs(content_hash),status text not null check(status in ('registered','verified')),
 curriculum jsonb not null check(memento_release_private.valid_curriculum(curriculum)),reviewer_name text not null,created_at timestamptz not null default now());
create index community_versions_hash_idx on memento_release_private.community_versions(blob_hash);
create index community_versions_catalog_idx on memento_release_private.community_versions(catalog_id,created_at desc);
create table memento_release_private.community_checks(
 catalog_id uuid not null references memento_release_private.community_packs(id) on delete cascade,revision integer not null,card_id text not null,
 decision text not null check(decision in ('check','delete','edit')),edited jsonb,primary key(catalog_id,revision,card_id),
 check((decision='edit')=(edited is not null)));
alter table memento_release_private.community_roles enable row level security;
alter table memento_release_private.community_packs enable row level security;
alter table memento_release_private.community_versions enable row level security;
alter table memento_release_private.community_checks enable row level security;
revoke all on memento_release_private.community_roles,memento_release_private.community_packs,memento_release_private.community_versions,memento_release_private.community_checks from public,anon,authenticated;
create function memento_release_private.community_role(u uuid) returns text language sql stable security definer set search_path='' as $$select coalesce((select role from memento_release_private.community_roles where user_id=u),'student')$$;
revoke all on function memento_release_private.community_role(uuid) from public,anon,authenticated;
-- Retain submitted and published snapshots even after deletion of the original account or library entry.
create or replace function memento_release_private.gc_pack_blob() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.blob_hash is null then return null;end if;
 if tg_op='UPDATE' then if new.blob_hash is not distinct from old.blob_hash then return null;end if;end if;
 perform pg_advisory_xact_lock(741028551);
 delete from memento_release_private.pack_blobs b where b.content_hash=old.blob_hash and not exists(select 1 from public.question_packs p where p.blob_hash=b.content_hash)
 and not exists(select 1 from memento_release_private.community_packs c where c.source_hash=b.content_hash or c.published_hash=b.content_hash)
 and not exists(select 1 from memento_release_private.community_versions v where v.blob_hash=b.content_hash);
 return null;
end$$;
-- Five private slots, independent of catalogue versions. Existing over-quota libraries are retained.
create or replace function memento_release_private.limit_pack() returns trigger language plpgsql security definer set search_path='' as $$
declare bytes bigint; n bigint; h text; body jsonb; shared boolean; previous_private boolean:=false;
begin
 if auth.uid() is distinct from new.user_id or auth.uid() is null then raise exception 'not authorized' using errcode='42501';end if;
 if jsonb_typeof(new.data) is distinct from 'object' or new.data->>'packId' is distinct from new.pack_id or jsonb_typeof(new.data->'questions') is distinct from 'array' then raise exception 'Ungültiges Fragenpaket.' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,8191));
 perform memento_release_private.write_budget('pack_day',30,true);
 h:=memento_release_private.pack_hash(new.data);body:=new.data-'packId';new.logical_bytes:=octet_length(new.data::text);
 shared:=exists(select 1 from memento_release_private.community_versions v where v.blob_hash=h);
 if tg_op='UPDATE' then previous_private:=old.blob_hash is not null and not exists(select 1 from memento_release_private.community_versions v where v.blob_hash=old.blob_hash);end if;
 if new.logical_bytes>5242880 or jsonb_array_length(new.data->'questions') not between 1 and 3000 then raise exception 'Maximal 5 MB und 3000 Karten pro Paket.' using errcode='PT413';end if;
 if not shared then
 select coalesce(sum(logical_bytes),0),count(*) into bytes,n from public.question_packs q where user_id=new.user_id and pack_id<>new.pack_id and blob_hash is not null and not exists(select 1 from memento_release_private.community_versions v where v.blob_hash=q.blob_hash);
 if (n>=5 and not previous_private) or bytes+new.logical_bytes>15728640 then raise exception 'Fünf private Paketplätze und 15 MB Privatkontingent. Registriere ein Paket oder entferne eine private Kopie.' using errcode='PT413';end if;
 end if;
 insert into memento_release_private.pack_blobs(content_hash,content) values(h,body) on conflict(content_hash) do nothing;
 if not exists(select 1 from memento_release_private.pack_blobs where content_hash=h and content=body) then raise exception 'Inhaltsprüfung fehlgeschlagen.';end if;
 new.blob_hash:=h;new.content_version:=md5(new.data::text);new.data:=null;return new;
end$$;
-- Only safe, structurally valid cards can be approved. The reviewer may retain or edit a card, never change its ID.
create function memento_release_private.community_card_ok(q jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare t text; n integer;
begin
 if jsonb_typeof(q) is distinct from 'object' or length(btrim(coalesce(q->>'id','')))=0 or length(btrim(coalesce(q->>'prompt','')))=0 or jsonb_typeof(q->'explanation') is distinct from 'string' then return false;end if;
 if q ? 'image' and q->'image'<>'null'::jsonb then
 if length(coalesce(q#>>'{image,alt}',''))=0 or not (coalesce(q#>>'{image,src}','') ~* '^questions/figures/[a-z0-9][a-z0-9._-]*\.(png|jpe?g|webp)$' or (length(q#>>'{image,src}')<350000 and q#>>'{image,src}' ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$')) then return false;end if;
 end if;
 t:=q->>'type';
 if t in ('single-choice','multiple-choice') then
 if jsonb_typeof(q->'choices') is distinct from 'array' then return false;end if;n:=jsonb_array_length(q->'choices');
 if n<2 or exists(select 1 from jsonb_array_elements(q->'choices') x where jsonb_typeof(x)<>'string' or length(btrim(x#>>'{}'))=0) then return false;end if;
 if t='single-choice' then return coalesce(jsonb_typeof(q->'correctIndex')='number' and q->>'correctIndex' ~ '^[0-9]+$' and (q->>'correctIndex')::numeric<n,false);end if;
 if jsonb_typeof(q->'correctIndices') is distinct from 'array' then return false;end if;
 return jsonb_array_length(q->'correctIndices')>=2 and (select count(distinct x)=count(*) from jsonb_array_elements(q->'correctIndices') x) and not exists(select 1 from jsonb_array_elements(q->'correctIndices') x where jsonb_typeof(x)<>'number' or x#>>'{}' !~ '^[0-9]+$' or (x#>>'{}')::numeric>=n);
 elsif t='free-text' then
 if jsonb_typeof(q->'answers') is distinct from 'array' then return false;end if;
 return jsonb_array_length(q->'answers')>0 and not exists(select 1 from jsonb_array_elements(q->'answers') x where jsonb_typeof(x)<>'string' or length(btrim(x#>>'{}'))=0);
 elsif t='short-text' then
 if jsonb_typeof(q->'criteria') is distinct from 'array' then return false;end if;
 return length(btrim(coalesce(q->>'modelAnswer','')))>0 and jsonb_array_length(q->'criteria') between 1 and 10 and not exists(select 1 from jsonb_array_elements(q->'criteria') x where length(btrim(coalesce(x->>'label','')))=0 or (x?'keywords' and jsonb_typeof(x->'keywords')<>'array'));
 end if;return false;
exception when others then return false;
end$$;
revoke all on function memento_release_private.community_card_ok(jsonb) from public,anon,authenticated;
create function memento_release_private.community_api(operation text,args jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); role_v text; target uuid; wanted text; rid uuid; c memento_release_private.community_packs%rowtype; v memento_release_private.community_versions%rowtype; h text; p jsonb; q jsonb; e jsonb; decision_v text; cur jsonb; outv jsonb; dest text; off_v integer; reviewer text; checks_n integer; kept jsonb; vid uuid; mod_ok boolean; teacher_ok boolean;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null) then raise exception 'Bestätigtes Konto erforderlich.' using errcode='42501';end if;
 role_v:=memento_release_private.community_role(uid);
 if jsonb_typeof(args) is distinct from 'object' or octet_length(args::text)>5242880 then raise exception 'Ungültige Anfrage.' using errcode='22023';end if;
 if operation='overview' then
 select jsonb_build_object('role',role_v,'private_count',(select count(*) from public.question_packs q where q.user_id=uid and not exists(select 1 from memento_release_private.community_versions v where v.blob_hash=q.blob_hash)),
 'own',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,title,stage,curriculum,source_id,revision from memento_release_private.community_packs where submitter=uid order by created_at desc limit 100) x),'[]'::jsonb),
 'queue',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,title,stage,curriculum,revision,moderator=uid as mine,teacher=uid as assigned from memento_release_private.community_packs where (role_v in ('admin','moderator') and stage<>'verified') or (role_v='teacher' and teacher=uid and stage in ('invited','reviewing')) order by created_at limit 200) x),'[]'::jsonb),
 'teachers',case when role_v in ('admin','moderator') then coalesce((select jsonb_agg(jsonb_build_object('id',r.user_id,'name',s.name)) from memento_release_private.community_roles r join public.memento_saves s on s.user_id=r.user_id where r.role='teacher'),'[]'::jsonb) else '[]'::jsonb end,
 'members',case when role_v='admin' then coalesce((select jsonb_agg(to_jsonb(x)) from (select s.user_id as id,s.name,memento_release_private.community_role(s.user_id) as role,exists(select 1 from memento_release_private.review_owner o where o.user_id=s.user_id) as root from public.memento_saves s join auth.users u on u.id=s.user_id where u.email_confirmed_at is not null order by s.name limit 500) x),'[]'::jsonb) else '[]'::jsonb end) into outv;
 elsif operation='role' then
 if role_v<>'admin' then raise exception 'Nur Administratoren vergeben Rollen.' using errcode='42501';end if;
 target:=(args->>'user_id')::uuid;wanted:=args->>'role';
 if target=uid or exists(select 1 from memento_release_private.review_owner where user_id=target) or wanted is null or wanted not in ('student','moderator','admin','teacher') or not exists(select 1 from auth.users where id=target and email_confirmed_at is not null) then raise exception 'Rollenänderung nicht erlaubt.' using errcode='42501';end if;
 perform memento_release_private.write_budget('community_roles',50,true);
 if wanted='student' then delete from memento_release_private.community_roles where user_id=target;else insert into memento_release_private.community_roles(user_id,role) values(target,wanted) on conflict(user_id) do update set role=excluded.role,granted_at=now();end if;
 -- Release unfinished assignments after role changes; published versions remain valid.
 update memento_release_private.community_packs set stage='queued',moderator=null,revision=revision+1 where moderator=target and stage='moderating' and wanted not in ('moderator','admin');
 update memento_release_private.community_packs set stage='registered',teacher=null,revision=revision+1 where teacher=target and stage in ('invited','reviewing') and wanted<>'teacher';
 return '{"ok":true}'::jsonb;
 elsif operation='list' then
 off_v:=coalesce((args->>'offset')::int,0);if off_v not between 0 and 100000 then raise exception 'Ungültige Seite.' using errcode='22023';end if;
 select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into outv from (select cp.id,cv.id as version_id,cp.title,cp.stage as status,cv.curriculum,cv.reviewer_name as display_name,jsonb_array_length(b.content->'questions') as card_count from memento_release_private.community_packs cp join lateral (select * from memento_release_private.community_versions where catalog_id=cp.id order by created_at desc,id limit 1) cv on true join memento_release_private.pack_blobs b on b.content_hash=cv.blob_hash where cp.published_hash is not null order by cp.title,cp.id limit 100 offset off_v) x;
 elsif operation='suggestions' then
 select coalesce(jsonb_agg(x.curriculum),'[]'::jsonb) into outv from (select distinct curriculum from memento_release_private.community_versions where curriculum->>'degree'=args->>'degree' and curriculum->>'semester'=args->>'semester' limit 200) x;
 elsif operation='properties' then
 select coalesce(jsonb_agg(jsonb_build_object('pack_id',q.pack_id,'added_at',q.added_at,'bytes',q.logical_bytes,'status',coalesce((select case when v.status='verified' then 'verified' when cp.published_hash=q.blob_hash and cp.stage='reviewing' then 'reviewing' else 'registered' end from memento_release_private.community_versions v join memento_release_private.community_packs cp on cp.id=v.catalog_id where v.blob_hash=q.blob_hash order by (v.status='verified') desc,v.created_at desc limit 1),'private'))),'[]'::jsonb) into outv from public.question_packs q where q.user_id=uid;
 elsif operation='import' then
 rid:=(args->>'id')::uuid;perform pg_advisory_xact_lock(741028551);
 select * into v from memento_release_private.community_versions where id=rid;if not found then raise exception 'Paket nicht verfügbar.' using errcode='42501';end if;
 dest:='verified-'||rid::text;select content||jsonb_build_object('packId',dest) into p from memento_release_private.pack_blobs where content_hash=v.blob_hash;
 if exists(select 1 from public.question_packs where user_id=uid and pack_id=dest and blob_hash is distinct from v.blob_hash) then raise exception 'Paket-ID bereits belegt.' using errcode='PT409';end if;
 if not exists(select 1 from public.question_packs where user_id=uid and pack_id=dest) then perform memento_release_private.put_pack(dest,p);end if;
 return jsonb_build_object('pack_id',dest);
 elsif operation='remove' then
 perform pg_advisory_xact_lock(741028551);perform pg_advisory_xact_lock(hashtextextended(uid::text,8191));
 perform memento_release_private.write_budget('pack_day',30,true);
 delete from public.question_packs where user_id=uid and pack_id=args->>'pack_id';
 return '{"ok":true}'::jsonb;
 elsif operation='submit' then
 if args->'consent' is distinct from 'true'::jsonb then raise exception 'Weitergaberechte bestätigen.' using errcode='22023';end if;
 perform pg_advisory_xact_lock(741028551);perform memento_release_private.write_budget('community_submit',10,true);
 select blob_hash into h from public.question_packs where user_id=uid and pack_id=args->>'pack_id';if not found then raise exception 'Eigenes Paket erforderlich.' using errcode='42501';end if;
 if exists(select 1 from memento_release_private.community_versions where blob_hash=h) then raise exception 'Inhalt bereits registriert.' using errcode='22023';end if;
 select content into p from memento_release_private.pack_blobs where content_hash=h;
 if (select count(distinct x->>'id') from jsonb_array_elements(p->'questions') x)<>jsonb_array_length(p->'questions') or exists(select 1 from jsonb_array_elements(p->'questions') x where not memento_release_private.community_card_ok(x)) then raise exception 'Paket enthält ungültige Karten. Bitte korrigieren.' using errcode='22023';end if;
 insert into memento_release_private.community_packs(submitter,source_id,source_hash,title) values(uid,args->>'pack_id',h,p->>'title') on conflict(submitter,source_id,source_hash) do nothing;
 return '{"ok":true}'::jsonb;
 else
 rid:=(args->>'id')::uuid;perform pg_advisory_xact_lock(741028551);
 select * into c from memento_release_private.community_packs where id=rid for update;
 if not found then raise exception 'Paket nicht verfügbar.' using errcode='42501';end if;
 mod_ok:=role_v in ('admin','moderator');teacher_ok:=role_v='teacher' and c.teacher=uid;
 if operation='claim' then
 if not mod_ok or c.stage not in ('queued','moderating') or (c.stage='moderating' and c.moderator is not null and c.moderator<>uid) then raise exception 'Prüfauftrag nicht verfügbar.' using errcode='42501';end if;
 update memento_release_private.community_packs set stage='moderating',moderator=uid where id=rid;return '{"ok":true}'::jsonb;
 elsif operation='invite' then
 if not mod_ok or c.stage<>'registered' then raise exception 'Nur registrierte Pakete zuweisen.' using errcode='42501';end if;
 target:=(args->>'teacher_id')::uuid;if target is null or memento_release_private.community_role(target)<>'teacher' then raise exception 'Freigegebene Lehrperson erforderlich.' using errcode='22023';end if;
 update memento_release_private.community_packs set stage='invited',teacher=target,revision=revision+1 where id=rid;return '{"ok":true}'::jsonb;
 elsif operation='accept' or operation='decline' then
 if not teacher_ok or c.stage<>'invited' then raise exception 'Keine eigene Einladung.' using errcode='42501';end if;
 update memento_release_private.community_packs set stage=case when operation='accept' then 'reviewing' else 'registered' end,teacher=case when operation='accept' then uid else null end where id=rid;return '{"ok":true}'::jsonb;
 elsif operation='release' then
 if not ((mod_ok and c.moderator=uid and c.stage='moderating') or (teacher_ok and c.stage='reviewing') or (role_v='admin' and c.stage in ('moderating','reviewing','invited'))) then raise exception 'Keine Berechtigung.' using errcode='42501';end if;
 update memento_release_private.community_packs set stage=case when c.stage='moderating' then 'queued' else 'registered' end,moderator=case when c.stage='moderating' then null else moderator end,teacher=null,revision=revision+1 where id=rid;return '{"ok":true}'::jsonb;
 end if;
 if not ((mod_ok and c.moderator=uid and c.stage='moderating') or (teacher_ok and c.stage='reviewing')) then raise exception 'Kein eigener aktiver Prüfauftrag.' using errcode='42501';end if;
 h:=case when c.stage='moderating' then c.source_hash else c.published_hash end;
 select content into p from memento_release_private.pack_blobs where content_hash=h;
 if operation='open' then
 outv:=jsonb_build_object('id',c.id,'revision',c.revision,'stage',c.stage,'curriculum',c.curriculum,'pack',p||jsonb_build_object('packId','review-'||rid::text),'checks',coalesce((select jsonb_object_agg(card_id,jsonb_build_object('decision',decision,'edited',edited)) from memento_release_private.community_checks where catalog_id=rid and revision=c.revision),'{}'::jsonb));
 elsif operation='check' then
 if (args->>'revision')::int is distinct from c.revision then raise exception 'Prüfversion geändert.' using errcode='PT409';end if;
 perform memento_release_private.write_budget('community_check',4000,true);
 select x into q from jsonb_array_elements(p->'questions') x where x->>'id'=args->>'card_id';if not found then raise exception 'Karte fehlt.' using errcode='22023';end if;
 decision_v:=args->>'decision';e:=args->'edited';
 if decision_v not in ('check','delete','edit') or decision_v is null then raise exception 'Ungültige Entscheidung.' using errcode='22023';end if;
 if decision_v='edit' then
 if not memento_release_private.community_card_ok(e) or e->>'id' is distinct from q->>'id' or e->>'categoryId' is distinct from q->>'categoryId' or e->>'subcategoryId' is distinct from q->>'subcategoryId' or octet_length(e::text)>400000 then raise exception 'Ungültige Kartenänderung.' using errcode='22023';end if;
 else e:=null;end if;
 insert into memento_release_private.community_checks(catalog_id,revision,card_id,decision,edited) values(rid,c.revision,q->>'id',decision_v,e) on conflict(catalog_id,revision,card_id) do update set decision=excluded.decision,edited=excluded.edited;
 return '{"ok":true}'::jsonb;
 elsif operation='finish' then
 if (args->>'revision')::int is distinct from c.revision then raise exception 'Prüfversion geändert.' using errcode='PT409';end if;
 cur:=args->'curriculum';if not memento_release_private.valid_curriculum(cur) then raise exception 'Studiengang, Semester, Modul und Veranstaltung angeben.' using errcode='22023';end if;
 if c.stage='reviewing' and args->'confirm_metadata' is distinct from 'true'::jsonb then raise exception 'Einordnung bestätigen.' using errcode='22023';end if;
 cur:=jsonb_build_object('degree',cur->>'degree','semester',(cur->>'semester')::int,'module_code',cur->>'module_code','module_name',btrim(cur->>'module_name'),'event_name',btrim(cur->>'event_name'));
 select count(*),coalesce(jsonb_agg(case when k.decision='edit' then k.edited else x.card end order by x.ord) filter(where k.decision<>'delete'),'[]'::jsonb) into checks_n,kept from jsonb_array_elements(p->'questions') with ordinality x(card,ord) join memento_release_private.community_checks k on k.catalog_id=rid and k.revision=c.revision and k.card_id=x.card->>'id';
 if checks_n<>jsonb_array_length(p->'questions') or jsonb_array_length(kept)=0 then raise exception 'Alle Karten prüfen; mindestens eine Karte muss erhalten bleiben.' using errcode='22023';end if;
 p:=jsonb_set(p,'{questions}',kept);if octet_length(p::text)>5242700 then raise exception 'Paket über 5 MB.' using errcode='PT413';end if;
 h:=memento_release_private.pack_hash(p);insert into memento_release_private.pack_blobs(content_hash,content) values(h,p) on conflict(content_hash) do nothing;
 if not exists(select 1 from memento_release_private.pack_blobs where content_hash=h and content=p) then raise exception 'Inhaltsprüfung fehlgeschlagen.';end if;
 select name into reviewer from public.memento_saves where user_id=uid;
 wanted:=case when c.stage='moderating' then 'registered' else 'verified' end;
 insert into memento_release_private.community_versions(catalog_id,blob_hash,status,curriculum,reviewer_name) values(rid,h,wanted,cur,coalesce(reviewer,'Prüfteam')) returning id into vid;
 update memento_release_private.community_packs set published_hash=h,curriculum=cur,stage=wanted,updated_at=now(),revision=revision+1 where id=rid;
 -- A registered original is already quota-exempt if identical. Corrected copies stay independent.
 return jsonb_build_object('version_id',vid,'status',wanted);
 else raise exception 'Unbekannte Aktion.' using errcode='22023';end if;
 end if;
 perform memento_release_private.charge_download(uid,outv);return outv;
end$$;
revoke all on function memento_release_private.community_api(text,jsonb) from public,anon,authenticated;
grant execute on function memento_release_private.community_api(text,jsonb) to authenticated;
create function public.memento_community(operation text,args jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$select memento_release_private.community_api(operation,args)$$;
revoke all on function public.memento_community(text,jsonb) from public,anon,authenticated;
grant execute on function public.memento_community(text,jsonb) to authenticated;
-- Existing verified friend imports continue to work with permanent version IDs.
create or replace view memento_release_private.study_catalog with (security_invoker=true) as
 select r.id,r.title,r.card_count,r.curriculum,r.decided_at,f.display_name,f.institution,q.blob_hash,q.logical_bytes
 from memento_release_private.pack_reviews r join memento_release_private.faculty f on f.user_id=r.reviewer_id and f.state='approved'
 join public.question_packs q on q.user_id=r.owner_id and q.pack_id=r.pack_id and q.content_version=r.version and q.blob_hash=r.content_hash
 where r.state='approved' and r.catalog_consent and r.curriculum is not null
 union all select v.id,p.title,jsonb_array_length(b.content->'questions'),v.curriculum,v.created_at,v.reviewer_name,''::text,v.blob_hash,b.content_bytes from memento_release_private.community_versions v join memento_release_private.community_packs p on p.id=v.catalog_id join memento_release_private.pack_blobs b on b.content_hash=v.blob_hash where v.status='verified';
-- Disable obsolete approval route (no existing reviews in this installation).
revoke execute on function public.memento_faculty(text,jsonb) from authenticated;
revoke execute on function memento_release_private.faculty_api(text,jsonb) from authenticated;
notify pgrst,'reload schema';