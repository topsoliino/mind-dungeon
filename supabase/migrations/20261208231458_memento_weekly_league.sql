-- Opt-in league; only aggregate weekly scores are visible to signed-in members.
create table public.memento_league (
 user_id uuid primary key references public.memento_social_profiles(user_id) on delete cascade,
 week_start date not null default (date_trunc('week',now() at time zone 'Europe/Berlin'))::date,
 score integer not null default 0 check(score between 0 and 10000)
);
create index memento_league_rank on public.memento_league(week_start,score desc,user_id);
alter table public.memento_league enable row level security;
revoke all on public.memento_league from public,anon,authenticated;
grant select,delete on public.memento_league to authenticated;
grant insert(user_id) on public.memento_league to authenticated;
create policy league_read on public.memento_league for select to authenticated using(true);
create policy league_join on public.memento_league for insert to authenticated with check(user_id=(select auth.uid()));
create policy league_leave on public.memento_league for delete to authenticated using(user_id=(select auth.uid()));
create schema if not exists memento_motivation_private;
revoke all on schema memento_motivation_private from public,anon,authenticated;
create function memento_motivation_private.week_score(p jsonb,w date) returns integer language sql immutable set search_path='' as $$
 select least(10000,count(distinct x)::integer) from jsonb_array_elements_text(case when jsonb_typeof(p#>array['motivation','weeks',w::text])='array' then p#>array['motivation','weeks',w::text] else '[]'::jsonb end) as t(x)
$$;
revoke all on function memento_motivation_private.week_score(jsonb,date) from public,anon,authenticated;
create function memento_motivation_private.league_join_score() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is distinct from new.user_id then raise exception 'not authorized' using errcode='42501'; end if;
 new.week_start := (date_trunc('week',now() at time zone 'Europe/Berlin'))::date;
 select memento_motivation_private.week_score(s.progress,new.week_start) into new.score from public.memento_saves s where s.user_id=new.user_id;
 new.score:=coalesce(new.score,0);
 return new;
end $$;
revoke all on function memento_motivation_private.league_join_score() from public,anon,authenticated;
create trigger memento_league_join before insert on public.memento_league for each row execute function memento_motivation_private.league_join_score();
create function memento_motivation_private.league_save_score() returns trigger language plpgsql security definer set search_path='' as $$
declare w date:=(date_trunc('week',now() at time zone 'Europe/Berlin'))::date;
begin
 if auth.uid() is not null and auth.uid() is distinct from new.user_id then raise exception 'not authorized' using errcode='42501'; end if;
 update public.memento_league set week_start=w,score=memento_motivation_private.week_score(new.progress,w) where user_id=new.user_id;
 return new;
end $$;
revoke all on function memento_motivation_private.league_save_score() from public,anon,authenticated;
create trigger memento_league_save after update of progress on public.memento_saves for each row when(old.progress is distinct from new.progress) execute function memento_motivation_private.league_save_score();
