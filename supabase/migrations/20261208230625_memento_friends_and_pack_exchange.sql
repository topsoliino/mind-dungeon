-- Additive, opt-in social features. No access to private learning progress.
create table public.memento_social_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 code uuid not null unique default gen_random_uuid(),
 display_name text not null check(char_length(btrim(display_name)) between 1 and 60),
 avatar text not null default 'pawlow' check(avatar in ('pawlow','minerva','amy','finn','milo','luna'))
);
create table public.memento_friends (
 id uuid primary key default gen_random_uuid(),
 sender uuid not null references public.memento_social_profiles(user_id) on delete cascade,
 recipient uuid not null references public.memento_social_profiles(user_id) on delete cascade,
 accepted boolean not null default false,
 created_at timestamptz not null default now(), check(sender<>recipient)
);
create unique index memento_friend_pair on public.memento_friends(least(sender,recipient),greatest(sender,recipient));
create index memento_friend_sender on public.memento_friends(sender);
create index memento_friend_recipient on public.memento_friends(recipient);
create table public.memento_messages (
 id uuid primary key default gen_random_uuid(), sender uuid not null references public.memento_social_profiles(user_id) on delete cascade,
 recipient uuid not null references public.memento_social_profiles(user_id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 2000),
 created_at timestamptz not null default now(), check(sender<>recipient)
);
create index memento_messages_pair on public.memento_messages(sender,recipient,created_at desc);
create index memento_messages_recipient on public.memento_messages(recipient);
create table public.memento_pack_catalog (
 owner uuid not null references public.memento_social_profiles(user_id) on delete cascade,
 pack_id text not null check(char_length(pack_id) between 1 and 200 and pack_id not like 'shared-%' and pack_id<>'kvt3-konfrontationsverfahren'),
 title text not null check(char_length(title) between 1 and 500),
 card_count int not null check(card_count>0),
 primary key(owner,pack_id)
);
create table public.memento_pack_exchange (
 id uuid primary key default gen_random_uuid(), sender uuid not null references public.memento_social_profiles(user_id) on delete cascade,
 recipient uuid not null references public.memento_social_profiles(user_id) on delete cascade,
 kind text not null check(kind in ('request','offer')),
 pack_id text not null check(char_length(pack_id) between 1 and 200 and pack_id not like 'shared-%' and pack_id<>'kvt3-konfrontationsverfahren'),
 title text not null check(char_length(title) between 1 and 500),
 payload jsonb, created_at timestamptz not null default now(),
 check(sender<>recipient), check((kind='request' and payload is null) or (kind='offer' and payload is not null and jsonb_typeof(payload)='object' and payload->>'packId'=pack_id and pg_column_size(payload)<=5242880)),
 unique(sender,recipient,kind,pack_id)
);
create index memento_exchange_recipient on public.memento_pack_exchange(recipient);
alter table public.memento_social_profiles enable row level security;
alter table public.memento_friends enable row level security;
alter table public.memento_messages enable row level security;
alter table public.memento_pack_catalog enable row level security;
alter table public.memento_pack_exchange enable row level security;
revoke all on public.memento_social_profiles,public.memento_friends,public.memento_messages,public.memento_pack_catalog,public.memento_pack_exchange from public,anon,authenticated;
grant select,insert,delete on public.memento_social_profiles,public.memento_friends,public.memento_pack_catalog,public.memento_pack_exchange to authenticated;
grant update(display_name,avatar) on public.memento_social_profiles to authenticated;
grant update(accepted) on public.memento_friends to authenticated;
grant select,insert on public.memento_messages to authenticated;
create policy social_directory on public.memento_social_profiles for select to authenticated using(true);
create policy social_insert on public.memento_social_profiles for insert to authenticated with check(user_id=(select auth.uid()));
create policy social_update on public.memento_social_profiles for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy social_delete on public.memento_social_profiles for delete to authenticated using(user_id=(select auth.uid()));
create policy friend_select on public.memento_friends for select to authenticated using((select auth.uid()) in(sender,recipient));
create policy friend_insert on public.memento_friends for insert to authenticated with check(sender=(select auth.uid()) and not accepted);
create policy friend_accept on public.memento_friends for update to authenticated using(recipient=(select auth.uid()) and not accepted) with check(recipient=(select auth.uid()) and accepted);
create policy friend_delete on public.memento_friends for delete to authenticated using((select auth.uid()) in(sender,recipient));
create policy message_select on public.memento_messages for select to authenticated using((select auth.uid()) in(sender,recipient) and exists(select 1 from public.memento_friends f where f.accepted and ((f.sender=memento_messages.sender and f.recipient=memento_messages.recipient) or (f.sender=memento_messages.recipient and f.recipient=memento_messages.sender))));
create policy message_insert on public.memento_messages for insert to authenticated with check(sender=(select auth.uid()) and exists(select 1 from public.memento_friends f where f.accepted and ((f.sender=memento_messages.sender and f.recipient=memento_messages.recipient) or (f.sender=memento_messages.recipient and f.recipient=memento_messages.sender))));
create policy catalog_select on public.memento_pack_catalog for select to authenticated using(owner=(select auth.uid()) or exists(select 1 from public.memento_friends f where f.accepted and ((f.sender=memento_pack_catalog.owner and f.recipient=(select auth.uid())) or (f.sender=(select auth.uid()) and f.recipient=memento_pack_catalog.owner))));
create policy catalog_insert on public.memento_pack_catalog for insert to authenticated with check(owner=(select auth.uid()) and exists(select 1 from public.question_packs q where q.user_id=(select auth.uid()) and q.pack_id=memento_pack_catalog.pack_id and q.data is not null and q.data->>'title'=memento_pack_catalog.title and jsonb_array_length(q.data->'questions')=memento_pack_catalog.card_count));
create policy catalog_delete on public.memento_pack_catalog for delete to authenticated using(owner=(select auth.uid()));
create policy exchange_select on public.memento_pack_exchange for select to authenticated using((select auth.uid()) in(sender,recipient) and exists(select 1 from public.memento_friends f where f.accepted and ((f.sender=memento_pack_exchange.sender and f.recipient=memento_pack_exchange.recipient) or (f.sender=memento_pack_exchange.recipient and f.recipient=memento_pack_exchange.sender))));
create policy exchange_insert on public.memento_pack_exchange for insert to authenticated with check(sender=(select auth.uid()) and exists(select 1 from public.memento_friends f where f.accepted and ((f.sender=memento_pack_exchange.sender and f.recipient=memento_pack_exchange.recipient) or (f.sender=memento_pack_exchange.recipient and f.recipient=memento_pack_exchange.sender))) and ((kind='request' and exists(select 1 from public.memento_pack_catalog c where c.owner=memento_pack_exchange.recipient and c.pack_id=memento_pack_exchange.pack_id and c.title=memento_pack_exchange.title)) or (kind='offer' and exists(select 1 from public.question_packs q where q.user_id=(select auth.uid()) and q.pack_id=memento_pack_exchange.pack_id and q.data=memento_pack_exchange.payload and q.data->>'title'=memento_pack_exchange.title))));
create policy exchange_delete on public.memento_pack_exchange for delete to authenticated using((select auth.uid()) in(sender,recipient));
