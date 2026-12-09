-- Renew only a still-valid owned installation; never activate an unregistered device.
do $$declare def text;begin
 select pg_get_functiondef('memento_release_private.push_user(text,jsonb)'::regprocedure) into def;
 if position('elsif operation=''disable'' then' in def)=0 then raise exception 'Unexpected push_user';end if;
 execute replace(def,'elsif operation=''disable'' then','elsif operation=''touch'' then
 update memento_release_private.push_devices set updated_at=now() where id=did and user_id=uid and endpoint=args->>''endpoint'' and updated_at<now()-interval ''1 day'';
 return ''{"ok":true}''::jsonb;
 elsif operation=''disable'' then');
end$$;
-- Use the timestamp of the events actually read, not the current clock, to avoid dropping concurrent events.
do $$declare def text;begin
 select pg_get_functiondef('public.memento_push_worker(text,text,jsonb)'::regprocedure) into def;
 if position('social text;' in def)=0 or position('into social from' in def)=0 then raise exception 'Unexpected worker';end if;
 def:=replace(def,'social text;','social text;social_at timestamptz;');
 def:=replace(def,'into social from',' ,max(e.event_at) into social,social_at from');
 def:=replace(def,'last_social=clock_timestamp()','last_social=social_at');
 -- A test must not be consumed by an unrelated notification; separate rate limit already applies.
 def:=replace(def,'and (x.attempt_day is distinct from today or x.attempts<24)','and (x.attempt_day is distinct from today or x.attempts<24)'); 
 execute def;
end$$;
-- Avoid idle invocations; send only if a device actually has an eligible event or daily slot.
create or replace function memento_release_private.dispatch_push() returns void language plpgsql security definer set search_path='' as $$
declare today date:=(now() at time zone 'Europe/Berlin')::date; hr integer:=extract(hour from now() at time zone 'Europe/Berlin');
begin
 if exists(select 1 from memento_release_private.push_config where vapid_public is null)
 or exists(select 1 from memento_release_private.push_devices x where x.updated_at<now()-interval '90 days' or ((x.attempt_day is distinct from today or x.attempts<24) and
 (x.test_requested or (x.last_daily is distinct from today and x.reminder_hour<=hr and (x.prefs->'daily'='true'::jsonb or x.prefs->'due'='true'::jsonb or x.prefs->'streak'='true'::jsonb or x.prefs->'league'='true'::jsonb)) or exists(select 1 from memento_release_private.push_events e where e.user_id=x.user_id and e.event_at>x.last_social and x.prefs->e.kind='true'::jsonb)))) then
 perform net.http_post(url:='https://lgpppwxreeppgcywvlld.supabase.co/functions/v1/memento-push',headers:=jsonb_build_object('Content-Type','application/json','x-memento-dispatch',(select dispatch_token from memento_release_private.push_config where singleton)),body:='{}'::jsonb,timeout_milliseconds:=100000);
 end if;
end$$;
select cron.schedule('memento-web-push','*/2 * * * *','select memento_release_private.dispatch_push()');
notify pgrst,'reload schema';