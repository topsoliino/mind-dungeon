-- Invite codes remain hashed; plaintext is returned once at creation.
alter table memento_release_private.invites add column id uuid not null default gen_random_uuid(),add column created_at timestamptz not null default now(),add column created_by uuid references auth.users(id) on delete set null,add column revoked_at timestamptz;
create unique index invites_public_id_idx on memento_release_private.invites(id);
alter table memento_release_private.invites enable row level security;
revoke all on memento_release_private.invites from public,anon,authenticated;
create function memento_release_private.beta_invites(operation text,args jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); n integer; days integer; code text; rid uuid; expiry timestamptz; result jsonb:='[]'::jsonb;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null) or memento_release_private.community_role(uid)<>'admin' then raise exception 'Nur Administratoren verwalten Beta-Einladungen.' using errcode='42501';end if;
 if jsonb_typeof(args) is distinct from 'object' or octet_length(args::text)>1024 then raise exception 'Ungültige Anfrage.' using errcode='22023';end if;
 if operation='list' then
 select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into result from (select id,created_at,expires_at,case when revoked_at is not null then 'revoked' when remaining=0 then 'used' when expires_at<=now() then 'expired' else 'active' end as status from memento_release_private.invites order by (remaining>0 and expires_at>now() and revoked_at is null) desc,created_at desc,id limit 100) x;
 perform memento_release_private.charge_download(uid,result);return result;
 elsif operation='create' then
 n:=coalesce((args->>'count')::int,1);days:=coalesce((args->>'days')::int,14);
 if n not between 1 and 10 or days not between 1 and 30 then raise exception '1–10 Codes, 1–30 Tage Gültigkeit.' using errcode='22023';end if;
 perform pg_advisory_xact_lock(913720045);
 perform memento_release_private.write_budget('beta_invites',20,true);
 if (select count(*) from memento_release_private.invites where remaining>0 and expires_at>now() and revoked_at is null)+n>100 then raise exception 'Maximal 100 aktive Einladungscodes.' using errcode='PT429';end if;
 expiry:=now()+make_interval(days=>days);
 for i in 1..n loop
 code:='MEMENTO-'||replace(gen_random_uuid()::text,'-','');
 insert into memento_release_private.invites(code_hash,remaining,expires_at,created_by) values(encode(sha256(convert_to(code,'UTF8')),'hex'),1,expiry,uid) returning id into rid;
 result:=result||jsonb_build_array(jsonb_build_object('id',rid,'code',code,'expires_at',expiry));
 end loop;
 return result;
 elsif operation='revoke' then
 rid:=(args->>'id')::uuid;
 perform memento_release_private.write_budget('beta_revoke',100,true);
 update memento_release_private.invites set remaining=0,revoked_at=now() where id=rid and remaining>0 and expires_at>now() and revoked_at is null;
 if not found then raise exception 'Code nicht mehr aktiv.' using errcode='PT409';end if;
 return '{"ok":true}'::jsonb;
 else raise exception 'Unbekannte Aktion.' using errcode='22023';end if;
end$$;
revoke all on function memento_release_private.beta_invites(text,jsonb) from public,anon,authenticated;
grant execute on function memento_release_private.beta_invites(text,jsonb) to authenticated;
create function public.memento_beta_invites(operation text,args jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$select memento_release_private.beta_invites(operation,args)$$;
revoke all on function public.memento_beta_invites(text,jsonb) from public,anon,authenticated;
grant execute on function public.memento_beta_invites(text,jsonb) to authenticated;
notify pgrst,'reload schema';