-- Close direct large-column reads; only the quota-accounted RPC can return payloads.
alter function public.memento_save_delta(timestamptz,jsonb,text) set schema memento_release_private;
alter function memento_release_private.memento_save_delta(timestamptz,jsonb,text) security definer;
revoke all on function memento_release_private.memento_save_delta(timestamptz,jsonb,text) from public,anon,authenticated;
grant execute on function memento_release_private.memento_save_delta(timestamptz,jsonb,text) to authenticated;
create function public.memento_save_delta(expected_at timestamptz,changes jsonb,profile_name text default null) returns jsonb language sql security invoker set search_path='' as $$select memento_release_private.memento_save_delta(expected_at,changes,profile_name)$$;
revoke all on function public.memento_save_delta(timestamptz,jsonb,text) from public,anon,authenticated;
grant execute on function public.memento_save_delta(timestamptz,jsonb,text) to authenticated;
-- Policies no longer need to expose private package bodies to callers.
do $$declare pol record;begin
 for pol in select policyname,tablename from pg_policies where schemaname='public' and tablename in ('memento_pack_catalog','memento_pack_exchange') and cmd='INSERT' loop
 execute format('drop policy %I on public.%I',pol.policyname,pol.tablename);
 end loop;end$$;
create policy catalog_insert_owned on public.memento_pack_catalog for insert to authenticated with check(owner=(select auth.uid()) and memento_release_private.catalog_ok(owner,pack_id,title,card_count));
create policy exchange_insert_request on public.memento_pack_exchange for insert to authenticated with check(sender=(select auth.uid()) and kind='request' and exists(select 1 from public.memento_friends f where f.accepted and ((f.sender=memento_pack_exchange.sender and f.recipient=memento_pack_exchange.recipient) or(f.recipient=memento_pack_exchange.sender and f.sender=memento_pack_exchange.recipient))) and exists(select 1 from public.memento_pack_catalog c where c.owner=memento_pack_exchange.recipient and c.pack_id=memento_pack_exchange.pack_id and c.title=memento_pack_exchange.title));
revoke select on public.memento_saves from authenticated;
grant select(user_id,name,active_pack_ids,created_at,updated_at) on public.memento_saves to authenticated;
revoke update on public.memento_saves from authenticated;
grant update(active_pack_ids,updated_at) on public.memento_saves to authenticated;
revoke select,insert,update on public.question_packs from authenticated;
grant select(user_id,pack_id,content_version) on public.question_packs to authenticated;
revoke select on public.memento_pack_exchange from authenticated;
grant select(id,sender,recipient,kind,pack_id,title,created_at) on public.memento_pack_exchange to authenticated;
revoke select on public.memento_league from authenticated;
grant select(user_id,week_start,score,share_photo,photo_version) on public.memento_league to authenticated;
revoke select on public.memento_messages from authenticated;
grant select(id,sender,recipient,created_at) on public.memento_messages to authenticated;
-- Daily buckets must not be deleted by the older minute-rate trigger.
create or replace function memento_release_private.limit_social() returns trigger language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); lim integer; daily integer; n integer;
begin
 if uid is null or new.sender is distinct from uid then raise exception 'not authorized' using errcode='42501';end if;
 lim:=case tg_table_name when 'memento_messages' then 30 when 'memento_friends' then 10 else 10 end;
 daily:=case tg_table_name when 'memento_messages' then 300 when 'memento_friends' then 20 else 40 end;
 perform memento_release_private.write_budget(tg_table_name,lim);
 perform memento_release_private.write_budget(tg_table_name||'_daily',daily,true);
 new.created_at:=clock_timestamp();return new;
end $$;
-- Initialize the first answer bucket from server-owned account age so a first exam can count.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.record_ranked(timestamptz,jsonb,text,jsonb)'::regprocedure) into def;
 if position('values(uid,1,nowts)' in def)=0 then raise exception 'rank bucket initializer not found';end if;
 execute replace(def,'values(uid,1,nowts)','values(uid,least(100,1+greatest(0,extract(epoch from nowts-coalesce((select created_at from auth.users where id=uid),nowts)))/3),nowts)');
end $$;
notify pgrst,'reload schema';
