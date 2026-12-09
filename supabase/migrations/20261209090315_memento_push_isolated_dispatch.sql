-- Fresh staging installations must not dispatch to production.
alter table memento_release_private.push_config add column dispatch_url text check(dispatch_url is null or dispatch_url ~ '^https://[a-z0-9]{20}\.supabase\.co/functions/v1/memento-push$');
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.dispatch_push()'::regprocedure) into def;
 if position('url:=''https://lgpppwxreeppgcywvlld.supabase.co/functions/v1/memento-push''' in def)=0 then raise exception 'Unexpected dispatcher';end if;
 def:=replace(def,'begin
 if exists','begin
 if not exists(select 1 from memento_release_private.push_config where dispatch_url is not null) then return;end if;
 if exists');
 def:=replace(def,'url:=''https://lgpppwxreeppgcywvlld.supabase.co/functions/v1/memento-push''','url:=(select dispatch_url from memento_release_private.push_config where singleton)');
 execute def;
end$$;
-- Meter status calls, consistent with the existing traffic protection.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.push_user(text,jsonb)'::regprocedure) into def;
 if position('hr integer;' in def)=0 or position('return jsonb_build_object(''public_key''' in def)=0 then raise exception 'Unexpected push status';end if;
 def:=replace(def,'hr integer;','hr integer;status_v jsonb;');
 def:=replace(def,'return jsonb_build_object(''public_key'',public_key,''registered'',found,''prefs'',coalesce(d.prefs,''{}''::jsonb),''hour'',coalesce(d.reminder_hour,18));','status_v:=jsonb_build_object(''public_key'',public_key,''registered'',found,''prefs'',coalesce(d.prefs,''{}''::jsonb),''hour'',coalesce(d.reminder_hour,18));perform memento_release_private.charge_download(uid,status_v);return status_v;');
 execute def;
end$$;
notify pgrst,'reload schema';