-- Rank every saved answer, including repetitions. Preserve private photos unless explicitly shared.
alter table public.memento_league drop constraint memento_league_score_check;
alter table public.memento_league alter column score type bigint;
alter table public.memento_league add constraint memento_league_score_nonnegative check(score>=0);
alter table public.memento_league add column share_photo boolean not null default false,
 add column photo text check(photo is null or (share_photo and char_length(photo)<=60000 and photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'));
grant insert(share_photo),update(share_photo) on public.memento_league to authenticated;
create policy league_photo_consent on public.memento_league for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create or replace function memento_motivation_private.week_score(p jsonb,w date) returns integer language sql immutable set search_path='' as $$
 select least(2147483647,coalesce(sum(case when v ~ '^[0-9]{1,10}$' then v::numeric else 0 end),0))::integer
 from (select p#>>array['dailyLearning',(w+i)::text,'answered'] v from generate_series(0,6) t(i)) d
$$;
create function memento_motivation_private.league_photo(p jsonb,allowed boolean) returns text language sql immutable set search_path='' as $$
 select case when allowed and p#>>'{profileAppearance,kind}'='photo' and char_length(p#>>'{profileAppearance,data}')<=60000 and (p#>>'{profileAppearance,data}') ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$' then p#>>'{profileAppearance,data}' end
$$;
revoke all on function memento_motivation_private.league_photo(jsonb,boolean) from public,anon,authenticated;
create or replace function memento_motivation_private.league_join_score() returns trigger language plpgsql security definer set search_path='' as $$
declare p jsonb;
begin
 if auth.uid() is distinct from new.user_id then raise exception 'not authorized' using errcode='42501'; end if;
 select s.progress into p from public.memento_saves s where s.user_id=new.user_id;
 new.week_start := (date_trunc('week',now() at time zone 'Europe/Berlin'))::date;
 new.score:=memento_motivation_private.week_score(p,new.week_start);
 new.photo:=memento_motivation_private.league_photo(p,new.share_photo);
 return new;
end $$;
create trigger memento_league_photo before update of share_photo on public.memento_league for each row execute function memento_motivation_private.league_join_score();
create or replace function memento_motivation_private.league_save_score() returns trigger language plpgsql security definer set search_path='' as $$
declare w date:=(date_trunc('week',now() at time zone 'Europe/Berlin'))::date; a text;
begin
 if auth.uid() is not null and auth.uid() is distinct from new.user_id then raise exception 'not authorized' using errcode='42501'; end if;
 a:=case when new.progress#>>'{profileAppearance,kind}'='avatar' and new.progress#>>'{profileAppearance,id}' in ('pawlow','minerva','amy','finn','milo','luna') then new.progress#>>'{profileAppearance,id}' else 'pawlow' end;
 update public.memento_social_profiles set display_name=new.name,avatar=a where user_id=new.user_id and (display_name is distinct from new.name or avatar is distinct from a);
 update public.memento_league set week_start=w,score=memento_motivation_private.week_score(new.progress,w),photo=memento_motivation_private.league_photo(new.progress,share_photo) where user_id=new.user_id;
 return new;
end $$;
drop trigger memento_league_save on public.memento_saves;
create trigger memento_league_save after update of name,progress on public.memento_saves for each row when(old.progress is distinct from new.progress or old.name is distinct from new.name) execute function memento_motivation_private.league_save_score();
update public.memento_social_profiles p set display_name=s.name,avatar=case when s.progress#>>'{profileAppearance,kind}'='avatar' and s.progress#>>'{profileAppearance,id}' in ('pawlow','minerva','amy','finn','milo','luna') then s.progress#>>'{profileAppearance,id}' else 'pawlow' end from public.memento_saves s where p.user_id=s.user_id;
update public.memento_league l set week_start=(date_trunc('week',now() at time zone 'Europe/Berlin'))::date,score=memento_motivation_private.week_score(s.progress,(date_trunc('week',now() at time zone 'Europe/Berlin'))::date) from public.memento_saves s where l.user_id=s.user_id;
