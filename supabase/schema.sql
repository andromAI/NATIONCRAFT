-- NATIONCRAFT Supabase foundation
-- Run in Supabase SQL Editor. Keep service_role keys server-side only.
create extension if not exists pgcrypto;

create table if not exists public.nc_players (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Player',
  country_code text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.nc_chat_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid references auth.users(id) on delete cascade,
  room text not null default 'global' check (room in ('global','private','diplomacy')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists nc_chat_room_created on public.nc_chat_messages(room,created_at desc);
create index if not exists nc_chat_private_pair on public.nc_chat_messages(sender_id,recipient_id,created_at desc);
create table if not exists public.nc_un_resolutions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 4 and 180),
  body text not null check (char_length(body) between 10 and 5000),
  chamber text not null default 'general' check (chamber in ('general','security_council')),
  status text not null default 'open' check (status in ('open','passed','rejected','closed')),
  created_by uuid not null references auth.users(id),
  closes_at timestamptz not null default now() + interval '3 days',
  created_at timestamptz not null default now()
);
create table if not exists public.nc_un_votes (
  id uuid primary key default gen_random_uuid(),
  resolution_id uuid not null references public.nc_un_resolutions(id) on delete cascade,
  player_id uuid not null references auth.users(id) on delete cascade,
  country_code text not null,
  choice text not null check (choice in ('yes','no','abstain')),
  created_at timestamptz not null default now(),
  unique(resolution_id,country_code)
);
create table if not exists public.nc_un_complaints (
  id uuid primary key default gen_random_uuid(),
  filed_by uuid not null references auth.users(id),
  country_code text not null,
  against_country text not null,
  subject text not null check (char_length(subject) between 4 and 180),
  details text not null check (char_length(details) between 20 and 5000),
  status text not null default 'submitted',
  created_at timestamptz not null default now()
);

alter table public.nc_players enable row level security;
alter table public.nc_chat_messages enable row level security;
alter table public.nc_un_resolutions enable row level security;
alter table public.nc_un_votes enable row level security;
alter table public.nc_un_complaints enable row level security;

create policy "players readable" on public.nc_players for select to authenticated using (true);
create policy "player inserts own profile" on public.nc_players for insert to authenticated with check (id=auth.uid());
create policy "player updates own profile" on public.nc_players for update to authenticated using (id=auth.uid()) with check (id=auth.uid());

create policy "global and diplomacy chat readable" on public.nc_chat_messages for select to authenticated
using (room in ('global','diplomacy') or sender_id=auth.uid() or recipient_id=auth.uid());
create policy "send chat as self" on public.nc_chat_messages for insert to authenticated
with check (sender_id=auth.uid() and ((room='private' and recipient_id is not null) or (room<>'private' and recipient_id is null)));

create policy "resolutions readable" on public.nc_un_resolutions for select to authenticated using (true);
create policy "players propose resolutions" on public.nc_un_resolutions for insert to authenticated with check (created_by=auth.uid());
create policy "votes readable" on public.nc_un_votes for select to authenticated using (true);
create policy "vote as self" on public.nc_un_votes for insert to authenticated with check (player_id=auth.uid());
create policy "complaints readable" on public.nc_un_complaints for select to authenticated using (true);
create policy "file complaint as self" on public.nc_un_complaints for insert to authenticated with check (filed_by=auth.uid());

-- One vote per country per resolution. The unique constraint prevents duplicate votes.
create or replace function public.nc_cast_vote(p_resolution uuid,p_choice text)
returns void language plpgsql security invoker set search_path=public as $$
declare v_country text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_choice not in ('yes','no','abstain') then raise exception 'Invalid vote'; end if;
  select country_code into v_country from public.nc_players where id=auth.uid();
  if v_country is null then raise exception 'Create your player profile first'; end if;
  if not exists(select 1 from public.nc_un_resolutions where id=p_resolution and status='open' and closes_at>now()) then
    raise exception 'Voting is closed';
  end if;
  insert into public.nc_un_votes(resolution_id,player_id,country_code,choice)
  values(p_resolution,auth.uid(),v_country,p_choice)
  on conflict(resolution_id,country_code) do update set player_id=excluded.player_id,choice=excluded.choice,created_at=now();
end $$;
grant execute on function public.nc_cast_vote(uuid,text) to authenticated;

alter publication supabase_realtime add table public.nc_chat_messages;
alter publication supabase_realtime add table public.nc_un_votes;
alter publication supabase_realtime add table public.nc_un_resolutions;
