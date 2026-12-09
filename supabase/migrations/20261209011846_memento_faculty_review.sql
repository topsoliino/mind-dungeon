-- Faculty review, private authorization and content-bound attestations.
create table memento_release_private.review_owner(singleton boolean primary key default true check(singleton),user_id uuid not null unique references auth.users(id) on delete cascade);
create table memento_release_private.review_activation(singleton boolean primary key default true check(singleton),code_hash text not null,expires_at timestamptz not null);
create table memento_release_private.faculty(user_id uuid primary key references auth.users(id) on delete cascade,display_name text not null check(length(display_name) between 1 and 100),institution text not null check(length(institution) between 1 and 160),note text not null default '' check(length(note)<=1000),state text not null check(state in ('pending','approved','rejected','revoked')),requested_at timestamptz not null default now(),decided_at timestamptz);
create table memento_release_private.pack_reviews(id uuid primary key default gen_random_uuid(),owner_id uuid not null references auth.users(id) on delete cascade,reviewer_id uuid not null references auth.users(id) on delete cascade,pack_id text not null,version text not null,content_hash text not null,title text not null,card_count integer not null check(card_count between 1 and 3000),state text not null default 'pending' check(state in ('pending','approved','changes','withdrawn')),decisions jsonb not null default '{}'::jsonb,feedback text not null default '' check(length(feedback)<=2000),created_at timestamptz not null default now(),decided_at timestamptz,check(owner_id<>reviewer_id),unique(owner_id,reviewer_id,pack_id,version));
create index pack_reviews_reviewer_idx on memento_release_private.pack_reviews(reviewer_id,state,created_at desc);
create index pack_reviews_owner_idx on memento_release_private.pack_reviews(owner_id,created_at desc);
create index pack_reviews_cert_idx on memento_release_private.pack_reviews(content_hash) where state='approved';
alter table memento_release_private.review_owner enable row level security;
alter table memento_release_private.review_activation enable row level security;
alter table memento_release_private.faculty enable row level security;
alter table memento_release_private.pack_reviews enable row level security;
revoke all on memento_release_private.review_owner,memento_release_private.review_activation,memento_release_private.faculty,memento_release_private.pack_reviews from public,anon,authenticated;
create function memento_release_private.review_hash(payload jsonb) returns text language sql immutable set search_path='' as $$select encode(sha256(convert_to((payload-'packId')::text,'UTF8')),'hex')$$;
revoke all on function memento_release_private.review_hash(jsonb) from public,anon,authenticated;
create function memento_release_private.faculty_api(operation text,args jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); admin boolean; teacher boolean; outv jsonb; target uuid; rr memento_release_private.pack_reviews%rowtype; pf memento_release_private.faculty%rowtype; data_v jsonb; version_v text; hash_v text; nm text; inst text; msg text; pack_v text; state_v text; decisions_v jsonb; code_v text; n integer; cnt integer; bad integer;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null) then raise exception 'Bestätigtes Konto erforderlich.' using errcode='42501';end if;
 if jsonb_typeof(args) is distinct from 'object' or octet_length(args::text)>524288 then raise exception 'Ungültige Anfrage.' using errcode='22023';end if;
 admin:=exists(select 1 from memento_release_private.review_owner where user_id=uid);
 teacher:=exists(select 1 from memento_release_private.faculty where user_id=uid and state='approved');
 if operation='overview' then
  select jsonb_build_object('admin',admin,'teacher',teacher,'owner_available',not exists(select 1 from memento_release_private.review_owner),'application',(select to_jsonb(f)-'user_id' from memento_release_private.faculty f where user_id=uid),
   'directory',coalesce((select jsonb_agg(x) from (select user_id,display_name,institution from memento_release_private.faculty where state='approved' and user_id<>uid order by display_name limit 100) x),'[]'::jsonb),
   'owned',coalesce((select jsonb_agg(x) from (select r.id,r.pack_id,r.title,r.card_count,r.state,r.feedback,r.created_at,r.decided_at,f.display_name,f.institution,coalesce(q.content_version=r.version,false) as current from memento_release_private.pack_reviews r join memento_release_private.faculty f on f.user_id=r.reviewer_id left join public.question_packs q on q.user_id=r.owner_id and q.pack_id=r.pack_id where r.owner_id=uid order by r.created_at desc limit 30) x),'[]'::jsonb),
   'assigned',case when teacher then coalesce((select jsonb_agg(x) from (select r.id,r.title,r.card_count,r.state,r.created_at,r.decided_at,coalesce(q.content_version=r.version,false) as current,coalesce(s.name,'Studierende Person') as sender_name from memento_release_private.pack_reviews r left join public.question_packs q on q.user_id=r.owner_id and q.pack_id=r.pack_id left join public.memento_saves s on s.user_id=r.owner_id where r.reviewer_id=uid order by (r.state='pending') desc,r.created_at desc limit 100) x),'[]'::jsonb) else '[]'::jsonb end,
   'applications',case when admin then coalesce((select jsonb_agg(x) from (select f.user_id,f.display_name,f.institution,f.note,f.state,f.requested_at,u.email from memento_release_private.faculty f join auth.users u on u.id=f.user_id order by (f.state='pending') desc,f.requested_at desc limit 100) x),'[]'::jsonb) else '[]'::jsonb end,
   'certificates',coalesce((select jsonb_agg(x) from (select distinct on(q.pack_id) q.pack_id,q.content_version,r.decided_at,f.display_name,f.institution from public.question_packs q join memento_release_private.pack_reviews r on r.content_hash=memento_release_private.review_hash(q.data) and r.state='approved' join memento_release_private.faculty f on f.user_id=r.reviewer_id and f.state='approved' where q.user_id=uid order by q.pack_id,r.decided_at desc) x),'[]'::jsonb)) into outv;
  perform memento_release_private.charge_download(uid,outv);return outv;
 elsif operation='claim_owner' then
  code_v:=btrim(coalesce(args->>'code',''));if length(code_v) not between 32 and 128 then raise exception 'Aktivierungscode ungültig.' using errcode='42501';end if;
  perform pg_advisory_xact_lock(704219887);
  if exists(select 1 from memento_release_private.review_owner) then raise exception 'Administrator bereits eingerichtet.' using errcode='42501';end if;
  delete from memento_release_private.review_activation where singleton and expires_at>now() and code_hash=encode(sha256(convert_to(code_v,'UTF8')),'hex');
  if not found then raise exception 'Aktivierungscode ungültig oder abgelaufen.' using errcode='42501';end if;
  insert into memento_release_private.review_owner(user_id) values(uid);return '{"ok":true}'::jsonb;
 elsif operation='apply' then
  nm:=btrim(coalesce(args->>'name',''));inst:=btrim(coalesce(args->>'institution',''));msg:=btrim(coalesce(args->>'note',''));
  if length(nm) not between 1 and 100 or length(inst) not between 1 and 160 or length(msg)>1000 then raise exception 'Name, Einrichtung und optionale Nachricht prüfen.' using errcode='22023';end if;
  perform memento_release_private.write_budget('faculty_apply',3,true);
  insert into memento_release_private.faculty(user_id,display_name,institution,note,state) values(uid,nm,inst,msg,'pending') on conflict(user_id) do update set display_name=excluded.display_name,institution=excluded.institution,note=excluded.note,state='pending',requested_at=now(),decided_at=null where faculty.state in ('rejected','revoked','pending');
  if not found then raise exception 'Rolle bereits freigegeben.' using errcode='42501';end if;return '{"ok":true}'::jsonb;
 elsif operation='decide_role' then
  if not admin then raise exception 'Nur der Betreiber kann Rollen vergeben.' using errcode='42501';end if;
  target:=(args->>'user_id')::uuid;state_v:=args->>'state';
  if target=uid or state_v not in ('approved','rejected','revoked') or state_v is null then raise exception 'Ungültige Rollenentscheidung.' using errcode='22023';end if;
  update memento_release_private.faculty set state=state_v,decided_at=now() where user_id=target and ((state='pending' and state_v in ('approved','rejected')) or (state='approved' and state_v='revoked'));
  if not found then raise exception 'Antrag wurde bereits geändert.' using errcode='PT409';end if;
  return '{"ok":true}'::jsonb;
 elsif operation='submit' then
  target:=(args->>'reviewer_id')::uuid;pack_v:=args->>'pack_id';
  if target is null or target=uid or not exists(select 1 from memento_release_private.faculty where user_id=target and state='approved') then raise exception 'Keine freigegebene Lehrperson.' using errcode='42501';end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text,9281));perform memento_release_private.write_budget('faculty_submit',5,true);
  if (select count(*) from memento_release_private.pack_reviews where owner_id=uid)>=30 or (select count(*) from memento_release_private.pack_reviews where owner_id=uid and state='pending')>=5 then raise exception 'Maximal 5 offene und 30 gespeicherte Prüfaufträge.' using errcode='PT429';end if;
  perform pg_advisory_xact_lock(hashtextextended(target::text,9282));
  if (select count(*) from memento_release_private.pack_reviews where reviewer_id=target and state='pending')>=30 then raise exception 'Diese Lehrperson hat derzeit zu viele offene Prüfungen.' using errcode='PT429';end if;
  select data,content_version into data_v,version_v from public.question_packs where user_id=uid and pack_id=pack_v for share;
  if not found or version_v is distinct from args->>'version' or jsonb_typeof(data_v->'questions') is distinct from 'array' then raise exception 'Paket nicht vorhanden oder geändert. Bitte aktualisieren.' using errcode='PT409';end if;
  cnt:=jsonb_array_length(data_v->'questions');
  if cnt not between 1 and 3000 or length(data_v->>'title') not between 1 and 500 or exists(select 1 from jsonb_array_elements(data_v->'questions') q where jsonb_typeof(q->'id') is distinct from 'string' or length(q->>'id') not between 1 and 300) or (select count(distinct q->>'id') from jsonb_array_elements(data_v->'questions') q)<>cnt then raise exception 'Paket ist nicht prüfbar.' using errcode='22023';end if;
  hash_v:=memento_release_private.review_hash(data_v);
  insert into memento_release_private.pack_reviews(owner_id,reviewer_id,pack_id,version,content_hash,title,card_count) values(uid,target,pack_v,version_v,hash_v,data_v->>'title',cnt) on conflict do nothing;
  if not found then raise exception 'Diese Version wurde bereits eingereicht.' using errcode='PT409';end if;return '{"ok":true}'::jsonb;
 elsif operation in ('open','save_review','finish','withdraw') then
  select * into rr from memento_release_private.pack_reviews where id=(args->>'id')::uuid for update;
  if not found or (rr.owner_id<>uid and (rr.reviewer_id<>uid or not teacher)) then raise exception 'Prüfauftrag nicht verfügbar.' using errcode='42501';end if;
  if operation='withdraw' then
   if uid=rr.owner_id or (teacher and uid=rr.reviewer_id) then delete from memento_release_private.pack_reviews where id=rr.id;return '{"ok":true}'::jsonb;end if;
  end if;
  if operation='open' then
   if uid=rr.reviewer_id and teacher then
    select data into data_v from public.question_packs where user_id=rr.owner_id and pack_id=rr.pack_id and content_version=rr.version;
   else data_v:=null;end if;
   outv:=jsonb_build_object('id',rr.id,'title',rr.title,'state',rr.state,'current',exists(select 1 from public.question_packs where user_id=rr.owner_id and pack_id=rr.pack_id and content_version=rr.version),'pack',data_v,'decisions',rr.decisions,'feedback',rr.feedback);
   perform memento_release_private.charge_download(uid,outv);return outv;
  end if;
  if not teacher or uid<>rr.reviewer_id or rr.state<>'pending' then raise exception 'Nur die zugewiesene Lehrperson darf diese Prüfung bearbeiten.' using errcode='42501';end if;
  perform memento_release_private.write_budget('faculty_review',60,true);
  select data into data_v from public.question_packs where user_id=rr.owner_id and pack_id=rr.pack_id and content_version=rr.version for share;
  if not found then raise exception 'Die Paketversion wurde geändert. Bitte erneut einreichen lassen.' using errcode='PT409';end if;
  decisions_v:=args->'decisions';msg:=btrim(coalesce(args->>'feedback',''));
  if jsonb_typeof(decisions_v) is distinct from 'object' or octet_length(decisions_v::text)>400000 or length(msg)>2000 then raise exception 'Ungültige Prüfvermerke.' using errcode='22023';end if;
  if exists(select 1 from jsonb_each(decisions_v) d where not exists(select 1 from jsonb_array_elements(data_v->'questions') q where q->>'id'=d.key) or jsonb_typeof(d.value) is distinct from 'object' or coalesce(d.value->>'state','') not in ('ok','changes') or length(coalesce(d.value->>'note',''))>500 or (d.value->>'state'='changes' and length(btrim(coalesce(d.value->>'note','')))=0)) then raise exception 'Ungültige Kartenprüfung; Korrekturhinweis erforderlich.' using errcode='22023';end if;
  select count(*),count(*) filter(where value->>'state'='changes') into n,bad from jsonb_each(decisions_v);
  state_v:='pending';
  if operation='finish' then
   if bad>0 then state_v:='changes';elsif n=rr.card_count then state_v:='approved';else raise exception 'Für eine Freigabe müssen alle Karten geprüft sein.' using errcode='22023';end if;
  end if;
  update memento_release_private.pack_reviews set decisions=decisions_v,feedback=msg,state=state_v,decided_at=case when state_v='pending' then null else now() end where id=rr.id;
  return jsonb_build_object('ok',true,'state',state_v);
 else raise exception 'Unbekannte Aktion.' using errcode='22023';
 end if;
end $$;
revoke all on function memento_release_private.faculty_api(text,jsonb) from public,anon,authenticated;
grant execute on function memento_release_private.faculty_api(text,jsonb) to authenticated;
create function public.memento_faculty(operation text,args jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$select memento_release_private.faculty_api(operation,args)$$;
revoke all on function public.memento_faculty(text,jsonb) from public,anon,authenticated;
grant execute on function public.memento_faculty(text,jsonb) to authenticated;
notify pgrst,'reload schema';
