-- Meter expensive read responses before sending them. Counts uncompressed JSON plus allowance for HTTP overhead.
create table memento_release_private.download_usage(user_id uuid not null references auth.users(id) on delete cascade,period date not null,kind text not null,bytes bigint not null,calls integer not null,primary key(user_id,period,kind));
create table memento_release_private.download_global(month date primary key,bytes bigint not null);
revoke all on memento_release_private.download_usage,memento_release_private.download_global from public,anon,authenticated;
create function memento_release_private.charge_download(uid uuid,result jsonb) returns void language plpgsql security definer set search_path='' as $$
declare d date:=(now() at time zone 'Europe/Berlin')::date; m date:=date_trunc('month',now() at time zone 'Europe/Berlin')::date; amount bigint:=coalesce(octet_length(result::text),4)+1024; n bigint; c integer;
begin
 if auth.uid() is distinct from uid or uid is null then raise exception 'not authorized' using errcode='42501';end if;
 insert into memento_release_private.download_usage values(uid,d,'day',amount,1) on conflict on constraint download_usage_pkey do update set bytes=download_usage.bytes+excluded.bytes,calls=download_usage.calls+1 returning bytes,calls into n,c;
 if n>26214400 or c>2000 then raise exception 'Tageslimit für Downloads erreicht.' using errcode='PT429';end if;
 insert into memento_release_private.download_usage values(uid,m,'month',amount,1) on conflict on constraint download_usage_pkey do update set bytes=download_usage.bytes+excluded.bytes,calls=download_usage.calls+1 returning bytes into n;
 if n>157286400 then raise exception 'Monatslimit für Downloads erreicht.' using errcode='PT429';end if;
 insert into memento_release_private.download_global values(m,amount) on conflict on constraint download_global_pkey do update set bytes=download_global.bytes+excluded.bytes returning bytes into n;
 if n>3000000000 then raise exception 'Beta-Downloadbudget erreicht. Bitte später erneut versuchen.' using errcode='PT429';end if;
end $$;
revoke all on function memento_release_private.charge_download(uuid,jsonb) from public,anon,authenticated;
create function memento_release_private.friend_pair(a uuid,b uuid) returns boolean language sql stable set search_path='' as $$select exists(select 1 from public.memento_friends where accepted and ((sender=a and recipient=b) or(sender=b and recipient=a)))$$;
revoke all on function memento_release_private.friend_pair(uuid,uuid) from public,anon,authenticated;
create function memento_release_private.read_data(resource text,ref text default null,version text default null,cursor_at timestamptz default null,cursor_id uuid default null,after_cursor boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); result jsonb; other uuid;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid) then raise exception 'not authenticated' using errcode='42501';end if;
 if resource='save' then select to_jsonb(s) into result from public.memento_saves s where user_id=uid;
 elsif resource='pack' then select to_jsonb(q)-'user_id' into result from public.question_packs q where user_id=uid and pack_id=ref;
 elsif resource='offer' then select to_jsonb(e) into result from public.memento_pack_exchange e where id=ref::uuid and recipient=uid and kind='offer' and memento_release_private.friend_pair(uid,sender);
 elsif resource='photo' then select jsonb_build_object('photo',photo) into result from public.memento_league where user_id=ref::uuid and share_photo and photo_version=version;
 elsif resource='chat' then
 other:=ref::uuid;if not memento_release_private.friend_pair(uid,other) then raise exception 'Freundschaft nicht verfügbar.' using errcode='42501';end if;
 if (cursor_at is null)<>(cursor_id is null) then raise exception 'Ungültiger Nachrichtenzeiger.' using errcode='22023';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at,x.id),'[]'::jsonb) into result from (
 select id,sender,recipient,body,created_at from public.memento_messages where ((sender=uid and recipient=other) or(sender=other and recipient=uid)) and (cursor_at is null or (after_cursor and (created_at,id)>(cursor_at,cursor_id)) or (not after_cursor and (created_at,id)<(cursor_at,cursor_id)))
 order by case when after_cursor then created_at end asc,case when after_cursor then id end asc,created_at desc,id desc limit 50) x;
 else raise exception 'Unbekannter Download.' using errcode='22023';end if;
 perform memento_release_private.charge_download(uid,result);return result;
end $$;
revoke all on function memento_release_private.read_data(text,text,text,timestamptz,uuid,boolean) from public,anon,authenticated;
grant execute on function memento_release_private.read_data(text,text,text,timestamptz,uuid,boolean) to authenticated;
create function public.memento_read(resource text,ref text default null,version text default null,cursor_at timestamptz default null,cursor_id uuid default null,after_cursor boolean default false) returns jsonb language sql security invoker set search_path='' as $$select memento_release_private.read_data(resource,ref,version,cursor_at,cursor_id,after_cursor)$$;
revoke all on function public.memento_read(text,text,text,timestamptz,uuid,boolean) from public,anon,authenticated;
grant execute on function public.memento_read(text,text,text,timestamptz,uuid,boolean) to authenticated;
create function memento_release_private.put_pack(source_pack text,package jsonb) returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null or not exists(select 1 from auth.users where id=uid) then raise exception 'not authenticated' using errcode='42501';end if;
 insert into public.question_packs(user_id,pack_id,data) values(uid,source_pack,package) on conflict(user_id,pack_id) do update set data=excluded.data;
end $$;
revoke all on function memento_release_private.put_pack(text,jsonb) from public,anon,authenticated;
grant execute on function memento_release_private.put_pack(text,jsonb) to authenticated;
create function public.memento_put_pack(source_pack text,package jsonb) returns void language sql security invoker set search_path='' as $$select memento_release_private.put_pack(source_pack,package)$$;
revoke all on function public.memento_put_pack(text,jsonb) from public,anon,authenticated;
grant execute on function public.memento_put_pack(text,jsonb) to authenticated;
create function memento_release_private.catalog_ok(owner_id uuid,source_pack text,pack_title text,card_count integer) returns boolean language sql stable security definer set search_path='' as $$select owner_id=auth.uid() and exists(select 1 from public.question_packs q where q.user_id=owner_id and q.pack_id=source_pack and q.data is not null and q.data->>'title'=pack_title and jsonb_array_length(q.data->'questions')=card_count)$$;
create function memento_release_private.offer_ok(owner_id uuid,source_pack text,pack_title text,package jsonb) returns boolean language sql stable security definer set search_path='' as $$select owner_id=auth.uid() and exists(select 1 from public.question_packs q where q.user_id=owner_id and q.pack_id=source_pack and q.data=package and q.data->>'title'=pack_title)$$;
revoke all on function memento_release_private.catalog_ok(uuid,text,text,integer),memento_release_private.offer_ok(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function memento_release_private.catalog_ok(uuid,text,text,integer),memento_release_private.offer_ok(uuid,text,text,jsonb) to authenticated;
create function memento_release_private.make_offer(target_user uuid,source_pack text) returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); result uuid;
begin
 if uid is null or not memento_release_private.friend_pair(uid,target_user) or source_pack='kvt3-konfrontationsverfahren' or source_pack like 'shared-%' then raise exception 'Paketfreigabe nicht erlaubt.' using errcode='42501';end if;
 insert into public.memento_pack_exchange(sender,recipient,kind,pack_id,title,payload) select uid,target_user,'offer',q.pack_id,q.data->>'title',q.data from public.question_packs q where q.user_id=uid and q.pack_id=source_pack and q.data is not null returning id into result;
 if result is null then raise exception 'Paket nicht verfügbar.' using errcode='22023';end if;return result;
end $$;
revoke all on function memento_release_private.make_offer(uuid,text) from public,anon,authenticated;
grant execute on function memento_release_private.make_offer(uuid,text) to authenticated;
create or replace function public.memento_offer_pack(target_user uuid,source_pack text) returns uuid language sql security invoker set search_path='' as $$select memento_release_private.make_offer(target_user,source_pack)$$;
-- Prevent unbounded pending offer snapshots.
create function memento_release_private.limit_exchange_bytes() returns trigger language plpgsql security definer set search_path='' as $$
declare bytes bigint; n bigint;
begin
 if auth.uid() is distinct from new.sender then raise exception 'not authorized' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(new.sender::text,8192));
 perform memento_release_private.write_budget('exchange_day',40,true);
 select count(*),coalesce(sum(octet_length(payload::text)),0) into n,bytes from public.memento_pack_exchange where sender=new.sender;
 if n>=30 or bytes+coalesce(octet_length(new.payload::text),0)>15728640 then raise exception 'Zu viele offene Paketangebote.' using errcode='PT429';end if;return new;
end $$;
revoke all on function memento_release_private.limit_exchange_bytes() from public,anon,authenticated;
create trigger memento_exchange_quota before insert on public.memento_pack_exchange for each row execute function memento_release_private.limit_exchange_bytes();
