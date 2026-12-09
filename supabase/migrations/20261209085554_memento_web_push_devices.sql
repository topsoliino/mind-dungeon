-- Opt-in, per-installation Web Push. All endpoint/key material is private.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create table memento_release_private.push_config(singleton boolean primary key default true check(singleton),dispatch_token text not null default (gen_random_uuid()::text||gen_random_uuid()::text),vapid_public text,vapid_private_secret uuid);
insert into memento_release_private.push_config(singleton) values(true);
create table memento_release_private.push_devices(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null unique check(length(endpoint)<=2048),p256dh text not null,auth_key text not null,
 prefs jsonb not null default '{}'::jsonb,reminder_hour integer not null default 18 check(reminder_hour between 0 and 23),
 updated_at timestamptz not null default now(),last_daily date,last_social timestamptz not null default now(),
 test_at timestamptz,test_requested boolean not null default false,attempt_day date,attempts integer not null default 0
);
create index push_devices_user_idx on memento_release_private.push_devices(user_id);
create table memento_release_private.push_events(user_id uuid not null references auth.users(id) on delete cascade,kind text not null check(kind in ('chat','friends','packs')),event_at timestamptz not null default now(),primary key(user_id,kind));
alter table memento_release_private.push_config enable row level security;
alter table memento_release_private.push_devices enable row level security;
alter table memento_release_private.push_events enable row level security;
revoke all on memento_release_private.push_config,memento_release_private.push_devices,memento_release_private.push_events from public,anon,authenticated;
-- Strict provider allowlist: no arbitrary URL fetches, ports, credentials, query strings or redirects.
create function memento_release_private.push_endpoint_ok(e text) returns boolean language sql immutable set search_path='' as $$
 select coalesce(length(e) between 25 and 2048 and e ~ '^https://(web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com)/[A-Za-z0-9_~./%+=:-]+$' and e !~ '/\.\.?(/|$)',false)
$$;
revoke all on function memento_release_private.push_endpoint_ok(text) from public,anon,authenticated;
create function memento_release_private.push_user(operation text,args jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); did uuid; d memento_release_private.push_devices%rowtype; public_key text; pr jsonb; e text; k text; a text; hr integer;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null) then raise exception 'Bestätigtes Konto erforderlich.' using errcode='42501';end if;
 if jsonb_typeof(args) is distinct from 'object' or octet_length(args::text)>8192 then raise exception 'Ungültige Anfrage.' using errcode='22023';end if;
 did:=(args->>'device_id')::uuid;
 if operation='status' then
 select vapid_public into public_key from memento_release_private.push_config where singleton;
 select * into d from memento_release_private.push_devices where id=did and user_id=uid;
 return jsonb_build_object('public_key',public_key,'registered',found,'prefs',coalesce(d.prefs,'{}'::jsonb),'hour',coalesce(d.reminder_hour,18));
 elsif operation='disable' then
 delete from memento_release_private.push_devices where id=did and user_id=uid;return '{"ok":true}'::jsonb;
 elsif operation='register' then
 if did is null then raise exception 'Gerät fehlt.' using errcode='22023';end if;
 if not exists(select 1 from memento_release_private.push_config where vapid_public is not null) then raise exception 'Push-Versand noch nicht eingerichtet.' using errcode='PT503';end if;
 perform memento_release_private.write_budget('push_register',20,true);
 e:=args#>>'{subscription,endpoint}';k:=args#>>'{subscription,keys,p256dh}';a:=args#>>'{subscription,keys,auth}';pr:=args->'prefs';hr:=(args->>'hour')::integer;
 if not memento_release_private.push_endpoint_ok(e) or coalesce(k,'') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(a,'') !~ '^[A-Za-z0-9_-]{22}$' or jsonb_typeof(pr) is distinct from 'object' or hr is null or hr not between 0 and 23 or exists(select 1 from jsonb_each(pr) x where x.key not in ('daily','due','streak','chat','friends','packs','league') or jsonb_typeof(x.value)<>'boolean') or not exists(select 1 from jsonb_each(pr) x where x.value='true'::jsonb) then raise exception 'Ungültige Push-Einstellungen.' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,914275));
 if exists(select 1 from memento_release_private.push_devices where (id=did or endpoint=e) and user_id<>uid) then raise exception 'Gerät ist bereits einem anderen Konto zugeordnet. Bitte dort abmelden oder Mitteilungen zurücksetzen.' using errcode='PT409';end if;
 if (select count(*) from memento_release_private.push_devices where user_id=uid and id<>did)>=3 then raise exception 'Maximal drei Geräte pro Konto.' using errcode='PT429';end if;
 delete from memento_release_private.push_devices where endpoint=e and user_id=uid and id<>did;
 insert into memento_release_private.push_devices(id,user_id,endpoint,p256dh,auth_key,prefs,reminder_hour) values(did,uid,e,k,a,pr,hr)
 on conflict(id) do update set endpoint=excluded.endpoint,p256dh=excluded.p256dh,auth_key=excluded.auth_key,prefs=excluded.prefs,reminder_hour=excluded.reminder_hour,updated_at=now(),last_social=now() where push_devices.user_id=uid;
 if not found then raise exception 'Gerät nicht verfügbar.' using errcode='42501';end if;
 return '{"ok":true}'::jsonb;
 elsif operation='test' then
 perform memento_release_private.write_budget('push_test',3,true);
 update memento_release_private.push_devices set test_at=now(),test_requested=true where id=did and user_id=uid and (test_at is null or test_at<now()-interval '2 minutes');
 if not found then raise exception 'Test frühestens nach zwei Minuten erneut möglich; Mitteilungen müssen aktiv sein.' using errcode='PT429';end if;
 return '{"ok":true}'::jsonb;
 else raise exception 'Unbekannte Aktion.' using errcode='22023';end if;
end$$;
revoke all on function memento_release_private.push_user(text,jsonb) from public,anon,authenticated;
grant execute on function memento_release_private.push_user(text,jsonb) to authenticated;
create function public.memento_push(operation text,args jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$select memento_release_private.push_user(operation,args)$$;
revoke all on function public.memento_push(text,jsonb) from public,anon,authenticated;
grant execute on function public.memento_push(text,jsonb) to authenticated;
-- Coalesce social activity; do not retain message text, names or package titles.
create function memento_release_private.push_social_event() returns trigger language plpgsql security definer set search_path='' as $$
declare target uuid;kind_v text;
begin
 if tg_table_name='memento_messages' then target:=new.recipient;kind_v:='chat';
 elsif tg_table_name='memento_pack_exchange' then target:=new.recipient;kind_v:='packs';
 elsif tg_table_name='memento_friends' then
 kind_v:='friends';if tg_op='INSERT' then target:=new.recipient;elsif new.accepted and not old.accepted then target:=new.sender;else return new;end if;
 else return new;end if;
 if exists(select 1 from memento_release_private.push_devices where user_id=target and prefs->kind_v='true'::jsonb) then
 insert into memento_release_private.push_events(user_id,kind,event_at) values(target,kind_v,clock_timestamp()) on conflict(user_id,kind) do update set event_at=excluded.event_at;
 end if;return new;
end$$;
revoke all on function memento_release_private.push_social_event() from public,anon,authenticated;
create trigger memento_push_chat after insert on public.memento_messages for each row execute function memento_release_private.push_social_event();
create trigger memento_push_packs after insert on public.memento_pack_exchange for each row execute function memento_release_private.push_social_event();
create trigger memento_push_friends after insert or update of accepted on public.memento_friends for each row execute function memento_release_private.push_social_event();
-- Only the Edge Function service role may call this internal dispatcher. Separate random cron credential.
create function public.memento_push_worker(operation text,dispatch_token text,args jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare cfg memento_release_private.push_config%rowtype;d memento_release_private.push_devices%rowtype; s record; today date:=(now() at time zone 'Europe/Berlin')::date; hr integer:=extract(hour from now() at time zone 'Europe/Berlin');daily boolean;social text;kind text;body text;items jsonb:='[]';count_v integer:=0; secret_id uuid; public_key text;private_key text; cap integer; due_v boolean; streak_v boolean; league_v boolean;
begin
 select * into cfg from memento_release_private.push_config where singleton and push_config.dispatch_token=memento_push_worker.dispatch_token;
 if not found then raise exception 'Unauthorized dispatcher.' using errcode='42501';end if;
 if operation='config' then
 return jsonb_build_object('public_key',cfg.vapid_public,'private_key',(select decrypted_secret from vault.decrypted_secrets where id=cfg.vapid_private_secret));
 elsif operation='init' then
 perform pg_advisory_xact_lock(295118201);
 select * into cfg from memento_release_private.push_config where singleton;
 if cfg.vapid_public is null then
 public_key:=args->>'public_key';private_key:=args->>'private_key';
 if coalesce(public_key,'') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(private_key,'') !~ '^[A-Za-z0-9_-]{43}$' then raise exception 'Invalid VAPID keys.' using errcode='22023';end if;
 secret_id:=vault.create_secret(private_key,'memento_web_push_vapid_private','Memento Web Push private key');
 update memento_release_private.push_config set vapid_public=public_key,vapid_private_secret=secret_id where singleton;
 end if;
 return '{"ok":true}'::jsonb;
 elsif operation='claim' then
 -- At-most-once attempts, bounded batches, no retry storms. Only current subscriptions.
 delete from memento_release_private.push_devices where updated_at<now()-interval '90 days';
 for d in select x.* from memento_release_private.push_devices x where (x.attempt_day is distinct from today or x.attempts<24) and
 (x.test_requested or (x.last_daily is distinct from today and x.reminder_hour<=hr and (x.prefs->'daily'='true'::jsonb or x.prefs->'due'='true'::jsonb or x.prefs->'streak'='true'::jsonb or x.prefs->'league'='true'::jsonb)) or exists(select 1 from memento_release_private.push_events e where e.user_id=x.user_id and e.event_at>x.last_social and x.prefs->e.kind='true'::jsonb))
 order by x.last_daily nulls first,x.last_social for update skip locked
 loop
 kind:=null;body:=null;daily:=d.last_daily is distinct from today and d.reminder_hour<=hr;
 select string_agg(e.kind,',' order by e.kind) into social from memento_release_private.push_events e where e.user_id=d.user_id and e.event_at>d.last_social and d.prefs->e.kind='true'::jsonb;
 if d.test_requested then kind:='test';body:='Pawlow sagt Hallo! Deine Memento-Mitteilungen funktionieren.';
 elsif daily then
 select progress,active_pack_ids into s from public.memento_saves where user_id=d.user_id;
 due_v:=false;streak_v:=false;league_v:=false;
 if found then
 if d.prefs->'due'='true'::jsonb and jsonb_typeof(s.progress->'review')='object' then
 select exists(select 1 from jsonb_each(s.progress->'review') j where jsonb_typeof(j.value->'dueAt')='number' and (j.value->>'dueAt')::numeric<=extract(epoch from now())*1000 and exists(select 1 from unnest(s.active_pack_ids) a where left(j.key,length('['||to_jsonb(a)::text||','))='['||to_jsonb(a)::text||',')) into due_v;
 end if;
 streak_v:=d.prefs->'streak'='true'::jsonb and s.progress#>array['motivation','activity',(today-1)::text]='true'::jsonb and coalesce(s.progress#>array['motivation','activity',today::text],'false'::jsonb)<>'true'::jsonb;
 league_v:=d.prefs->'league'='true'::jsonb and extract(isodow from today)=1 and exists(select 1 from public.memento_league where user_id=d.user_id);
 if d.prefs->'daily'='true'::jsonb and cardinality(s.active_pack_ids)>0 then kind:='daily';body:='Pawlow hat eine Frage aus deinen aktiven Paketen für dich.';
 elsif due_v then kind:='due';body:='In deinen aktiven Paketen warten fällige Wiederholungen.';
 elsif streak_v then kind:='streak';body:='Eine kurze Lernrunde kann deine Lernserie fortsetzen.';
 elsif league_v then kind:='league';body:='Eine neue Memento-Wochenliga beginnt.';
 end if;
 if kind is not null and kind<>'due' and due_v then body:=body||' Auch Wiederholungen sind fällig.';end if;
 if kind is not null and kind<>'streak' and streak_v then body:=body||' Deine Lernserie wartet.';end if;
 if kind is not null and kind<>'league' and league_v then body:=body||' Neue Wochenliga.';end if;
 end if;
 update memento_release_private.push_devices set last_daily=today where id=d.id;
 end if;
 if kind is null and social is not null then
 kind:='friends';body:=case when social='chat' then 'Du hast eine neue Chatnachricht.' when social='friends' then 'Es gibt Neuigkeiten zu deinen Freundschaften.' when social='packs' then 'Es gibt Neuigkeiten zu deinem Paketaustausch.' else 'Es gibt Neuigkeiten bei deinen Freunden und Paketen.' end;
 update memento_release_private.push_devices set last_social=clock_timestamp() where id=d.id;
 end if;
 if kind is not null then
 update memento_release_private.push_devices set attempts=case when attempt_day=today then attempts+1 else 1 end,attempt_day=today,test_requested=false where id=d.id;
 items:=items||jsonb_build_array(jsonb_build_object('id',d.id,'endpoint',d.endpoint,'keys',jsonb_build_object('p256dh',d.p256dh,'auth',d.auth_key),'kind',kind,'body',body,'day',today::text));
 count_v:=count_v+1;exit when count_v>=100;
 end if;
 end loop;
 return items;
 elsif operation='expired' then
 delete from memento_release_private.push_devices where id=(args->>'id')::uuid and endpoint=args->>'endpoint';return '{"ok":true}'::jsonb;
 else raise exception 'Unknown worker operation.' using errcode='22023';end if;
end$$;
revoke all on function public.memento_push_worker(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.memento_push_worker(text,text,jsonb) to service_role;
-- Do not send project API keys through pg_net. Cron invokes only the fixed project endpoint.
create function memento_release_private.dispatch_push() returns void language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from memento_release_private.push_config where vapid_public is null) or exists(select 1 from memento_release_private.push_devices) then
 perform net.http_post(url:='https://lgpppwxreeppgcywvlld.supabase.co/functions/v1/memento-push',headers:=jsonb_build_object('Content-Type','application/json','x-memento-dispatch',(select dispatch_token from memento_release_private.push_config where singleton)),body:='{}'::jsonb,timeout_milliseconds:=100000);
 end if;
end$$;
revoke all on function memento_release_private.dispatch_push() from public,anon,authenticated;
-- Schedule is installed after the function has been deployed and authenticated.
notify pgrst,'reload schema';