create table public.memento_saves (
 user_id uuid primary key references auth.users(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 1 and 60),
 active_pack_ids text[] not null default array['kvt3-konfrontationsverfahren']::text[] check (cardinality(active_pack_ids) between 1 and 100 and array_position(active_pack_ids,null) is null),
 guild jsonb not null default '{"schema":1,"stability":100,"entities":[],"strands":[],"resources":{}}'::jsonb check (jsonb_typeof(guild)='object'),
 progress jsonb not null default '{"answered":0,"correct":0,"artifacts":0}'::jsonb check (jsonb_typeof(progress)='object'),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.memento_saves enable row level security;
revoke all on public.memento_saves from public,anon,authenticated;
grant select,insert,update on public.memento_saves to authenticated;
create policy "memento select own" on public.memento_saves for select to authenticated using ((select auth.uid())=user_id);
create policy "memento insert own" on public.memento_saves for insert to authenticated with check ((select auth.uid())=user_id);
create policy "memento update own" on public.memento_saves for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
