create or replace function memento_release_private.write_budget(kind text,lim integer,bucket_day boolean default false) returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); b timestamptz:=case when bucket_day then date_trunc('day',now()) else date_trunc('minute',now()) end; n integer;
begin
 if uid is null then raise exception 'not authenticated' using errcode='42501';end if;
 delete from memento_release_private.rate_events where user_id=uid and rate_events.kind=write_budget.kind and bucket<b-interval '2 days';
 insert into memento_release_private.rate_events(user_id,kind,bucket,count) values(uid,kind,b,1) on conflict on constraint rate_events_pkey do update set count=memento_release_private.rate_events.count+1 returning count into n;
 if n>lim then raise exception 'Nutzungslimit erreicht. Bitte später erneut versuchen.' using errcode='PT429';end if;
end $$;