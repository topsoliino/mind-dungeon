-- Phase 5: incremental saves, versioned packages, compact sharing, abuse limits.
alter table public.question_packs add column content_version text generated always as (md5(data::text)) stored;
create function public.memento_save_delta(expected_at timestamptz, changes jsonb, profile_name text default null) returns jsonb language plpgsql security invoker set search_path='' as $$
declare p jsonb; op jsonb; path text[]; stamp timestamptz; uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'not authenticated' using errcode='42501';end if;
 if jsonb_typeof(changes) is distinct from 'array' or jsonb_array_length(changes)>20000 or pg_column_size(changes)>5242880 then raise exception 'invalid changes' using errcode='22023';end if;
 select progress into p from public.memento_saves where user_id=uid and updated_at=expected_at for update;
 if not found then raise exception 'Lernstand wurde auf einem anderen Gerät geändert.' using errcode='PT409';end if;
 for op in select value from jsonb_array_elements(changes) loop
  if jsonb_typeof(op->'path') is distinct from 'array' or jsonb_array_length(op->'path') not between 1 and 20 or exists(select 1 from jsonb_array_elements(op->'path') v where jsonb_typeof(v) <> 'string') then raise exception 'invalid path' using errcode='22023';end if;
  select array_agg(v order by n) into path from jsonb_array_elements_text(op->'path') with ordinality t(v,n);
  if op->>'op'='set' and op ? 'value' then p:=jsonb_set(p,path,op->'value',true);
  elsif op->>'op'='remove' then p:=p #- path;
  else raise exception 'invalid operation' using errcode='22023';end if;
 end loop;
 if jsonb_typeof(p) is distinct from 'object' or pg_column_size(p)>10485760 then raise exception 'invalid progress size' using errcode='22023';end if;
 update public.memento_saves set progress=p,name=coalesce(profile_name,name),updated_at=clock_timestamp() where user_id=uid and updated_at=expected_at returning updated_at into stamp;
 if not found then raise exception 'Lernstand wurde auf einem anderen Gerät geändert.' using errcode='PT409';end if;
 return jsonb_build_object('updated_at',stamp);
end $$;
revoke all on function public.memento_save_delta(timestamptz,jsonb,text) from public,anon,authenticated;
grant execute on function public.memento_save_delta(timestamptz,jsonb,text) to authenticated;
create function public.memento_offer_pack(target_user uuid, source_pack text) returns uuid language plpgsql security invoker set search_path='' as $$
declare result uuid;
begin
 insert into public.memento_pack_exchange(sender,recipient,kind,pack_id,title,payload)
 select auth.uid(),target_user,'offer',q.pack_id,q.data->>'title',q.data from public.question_packs q where q.user_id=auth.uid() and q.pack_id=source_pack returning id into result;
 if result is null then raise exception 'Paket nicht verfügbar.' using errcode='22023';end if;return result;
end $$;
revoke all on function public.memento_offer_pack(uuid,text) from public,anon,authenticated;
grant execute on function public.memento_offer_pack(uuid,text) to authenticated;
create index if not exists memento_message_rate on public.memento_messages(sender,created_at desc);
create index if not exists memento_friend_rate on public.memento_friends(sender,created_at desc);
create index if not exists memento_exchange_rate on public.memento_pack_exchange(sender,created_at desc);
create schema if not exists memento_release_private;
revoke all on schema memento_release_private from public,anon,authenticated;
create table memento_release_private.rate_events(user_id uuid not null references auth.users(id) on delete cascade, kind text not null, bucket timestamptz not null, count integer not null,primary key(user_id,kind,bucket));
revoke all on memento_release_private.rate_events from public,anon,authenticated;
create function memento_release_private.limit_social() returns trigger language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); lim integer; n integer; minute timestamptz:=date_trunc('minute',clock_timestamp());
begin
 if uid is null or new.sender is distinct from uid then raise exception 'not authorized' using errcode='42501';end if;
 lim:=case tg_table_name when 'memento_messages' then 30 when 'memento_friends' then 10 else 10 end;
 delete from memento_release_private.rate_events where user_id=uid and bucket<minute-interval '2 minutes';
 insert into memento_release_private.rate_events(user_id,kind,bucket,count) values(uid,tg_table_name,minute,1) on conflict(user_id,kind,bucket) do update set count=memento_release_private.rate_events.count+1 returning count into n;
 if n>lim then raise exception 'Bitte warte einen Moment, bevor du weitere Anfragen sendest.' using errcode='PT429';end if;
 new.created_at:=clock_timestamp();return new;
end $$;
revoke all on function memento_release_private.limit_social() from public,anon,authenticated;
create trigger memento_chat_limit before insert on public.memento_messages for each row execute function memento_release_private.limit_social();
create trigger memento_friend_limit before insert on public.memento_friends for each row execute function memento_release_private.limit_social();
create trigger memento_exchange_limit before insert on public.memento_pack_exchange for each row execute function memento_release_private.limit_social();
-- Optional signup hook, must be activated through the Auth dashboard by the project owner.
create table memento_release_private.invites(code_hash text primary key,remaining integer not null check(remaining>=0),expires_at timestamptz not null);
revoke all on memento_release_private.invites from public,anon,authenticated;
create function public.memento_before_signup(event jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare code text:=event#>>'{user,user_metadata,invite_code}'; n integer;
begin
 if code is null or char_length(code)>128 then return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Ein gültiger Einladungscode ist erforderlich.'));end if;
 update memento_release_private.invites set remaining=remaining-1 where code_hash=encode(sha256(convert_to(btrim(code),'UTF8')),'hex') and remaining>0 and expires_at>now() returning remaining into n;
 if not found then return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Einladungscode ungültig oder aufgebraucht.'));end if;
 return '{}'::jsonb;
end $$;
revoke all on function public.memento_before_signup(jsonb) from public,anon,authenticated;
grant execute on function public.memento_before_signup(jsonb) to supabase_auth_admin;
-- Self deletion only. Reauthentication and explicit confirmation in UI.
create function public.memento_delete_account() returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null or not exists(select 1 from auth.users where id=uid) then raise exception 'not authenticated' using errcode='42501';end if;
 delete from auth.users where id=uid;
end $$;
revoke all on function public.memento_delete_account() from public,anon,authenticated;
grant execute on function public.memento_delete_account() to authenticated;
