-- NATIONCRAFT multiplayer lobby migration
-- Player profiles required by the login and lobby flow.
create table if not exists public.nc_players(
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default 'Player',
 country_code text not null default 'XX',
 created_at timestamptz not null default now()
);
alter table public.nc_players enable row level security;
drop policy if exists "player profiles visible to authenticated" on public.nc_players;
create policy "player profiles visible to authenticated" on public.nc_players
 for select to authenticated using(true);
drop policy if exists "players insert own profile" on public.nc_players;
create policy "players insert own profile" on public.nc_players
 for insert to authenticated with check(id=auth.uid());
drop policy if exists "players update own profile" on public.nc_players;
create policy "players update own profile" on public.nc_players
 for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
grant usage on schema public to authenticated;
grant select,insert,update on table public.nc_players to authenticated;


-- Run after schema.sql in Supabase SQL Editor. Never expose service_role.
create extension if not exists pgcrypto;
create table if not exists public.nc_lobbies(
 id uuid primary key default gen_random_uuid(),
 invite_code text not null unique,
 name text not null check(char_length(name) between 2 and 40),
 host_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'waiting' check(status in('waiting','started','closed')),
 created_at timestamptz not null default now()
);
create table if not exists public.nc_lobby_players(
 lobby_id uuid not null references public.nc_lobbies(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 country_code text,
 country_name text,
 is_ready boolean not null default false,
 created_at timestamptz not null default now(),
 primary key(lobby_id,user_id),
 unique(lobby_id,country_code)
);
create index if not exists nc_lobby_players_lobby on public.nc_lobby_players(lobby_id);
alter table public.nc_lobbies enable row level security;
alter table public.nc_lobby_players enable row level security;
drop policy if exists "lobbies visible to authenticated" on public.nc_lobbies;
create policy "lobbies visible to authenticated" on public.nc_lobbies for select to authenticated using(true);
drop policy if exists "lobby members visible" on public.nc_lobby_players;
create policy "lobby members visible" on public.nc_lobby_players for select to authenticated using(true);
drop policy if exists "players leave own lobby" on public.nc_lobby_players;
create policy "players leave own lobby" on public.nc_lobby_players for delete to authenticated using(user_id=auth.uid());
create or replace function public.nc_create_lobby(p_name text)
returns public.nc_lobbies language plpgsql security definer set search_path=public as $$
declare v public.nc_lobbies; c text;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from public.nc_players where id=auth.uid()) then raise exception 'Create your player profile first'; end if;
 c:=upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
 insert into public.nc_lobbies(invite_code,name,host_id) values(c,left(trim(p_name),40),auth.uid()) returning * into v;
 insert into public.nc_lobby_players(lobby_id,user_id) values(v.id,auth.uid());
 return v;
end $$;
create or replace function public.nc_join_lobby(p_code text)
returns public.nc_lobbies language plpgsql security definer set search_path=public as $$
declare v public.nc_lobbies;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from public.nc_players where id=auth.uid()) then raise exception 'Create your player profile first'; end if;
 select * into v from public.nc_lobbies where invite_code=upper(trim(p_code)) and status='waiting';
 if v.id is null then raise exception 'Lobby not found or already started'; end if;
 insert into public.nc_lobby_players(lobby_id,user_id) values(v.id,auth.uid()) on conflict(lobby_id,user_id) do nothing;
 return v;
end $$;
create or replace function public.nc_claim_country(p_lobby uuid,p_country_code text,p_country_name text)
returns void language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from public.nc_lobby_players m join public.nc_lobbies l on l.id=m.lobby_id where m.lobby_id=p_lobby and m.user_id=auth.uid() and l.status='waiting') then raise exception 'You are not an active member of this waiting lobby'; end if;
 if trim(p_country_code)='' then raise exception 'Invalid country'; end if;
 update public.nc_lobby_players set country_code=trim(p_country_code),country_name=left(trim(p_country_name),100)
 where lobby_id=p_lobby and user_id=auth.uid();
 if not found then raise exception 'Lobby membership not found'; end if;
 update public.nc_players set country_code=trim(p_country_code) where id=auth.uid();
end $$;
create or replace function public.nc_start_lobby(p_lobby uuid)
returns public.nc_lobbies language plpgsql security definer set search_path=public as $$
declare v public.nc_lobbies; total integer; chosen integer;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select * into v from public.nc_lobbies where id=p_lobby for update;
 if v.host_id<>auth.uid() then raise exception 'Only the lobby host can start'; end if;
 if v.status<>'waiting' then raise exception 'Lobby already started'; end if;
 select count(*),count(country_code) into total,chosen from public.nc_lobby_players where lobby_id=p_lobby;
 if total<1 or total<>chosen then raise exception 'Every player must select a unique country'; end if;
 update public.nc_lobbies set status='started' where id=p_lobby returning * into v;
 update public.nc_lobby_players set is_ready=true where lobby_id=p_lobby;
 return v;
end $$;
revoke all on function public.nc_create_lobby(text) from public;
revoke all on function public.nc_join_lobby(text) from public;
revoke all on function public.nc_claim_country(uuid,text,text) from public;
revoke all on function public.nc_start_lobby(uuid) from public;
grant execute on function public.nc_create_lobby(text),public.nc_join_lobby(text),public.nc_claim_country(uuid,text,text),public.nc_start_lobby(uuid) to authenticated;
do $
begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='nc_lobby_players') then
   alter publication supabase_realtime add table public.nc_lobby_players;
  end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='nc_lobbies') then
   alter publication supabase_realtime add table public.nc_lobbies;
  end if;
 end if;
end $;
notify pgrst, 'reload schema';
