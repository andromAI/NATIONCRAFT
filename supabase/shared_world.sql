-- Shared multiplayer world: server-authoritative economy, alliances and UN.
-- Run this migration AFTER supabase/multiplayer.sql in Supabase SQL Editor.
-- No service-role key is used by the client. All mutations go through SECURITY DEFINER RPCs.

create table if not exists public.nc_worlds(
 lobby_id uuid primary key references public.nc_lobbies(id) on delete cascade,
 revision bigint not null default 0,
 state jsonb not null,
 updated_by uuid references auth.users(id),
 updated_at timestamptz not null default now()
);
create table if not exists public.nc_world_events(
 id bigint generated always as identity primary key,
 lobby_id uuid not null references public.nc_lobbies(id) on delete cascade,
 revision bigint not null,
 actor_id uuid not null references auth.users(id) on delete cascade,
 country_code text not null,
 event_type text not null,
 payload jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 unique(lobby_id,revision)
);
create index if not exists nc_world_events_lobby_revision on public.nc_world_events(lobby_id,revision desc);
alter table public.nc_worlds enable row level security;
alter table public.nc_world_events enable row level security;
drop policy if exists "world state visible to lobby members" on public.nc_worlds;
create policy "world state visible to lobby members" on public.nc_worlds
 for select to authenticated using(exists(
  select 1 from public.nc_lobby_players m where m.lobby_id=nc_worlds.lobby_id and m.user_id=auth.uid()
 ));
drop policy if exists "world events visible to lobby members" on public.nc_world_events;
create policy "world events visible to lobby members" on public.nc_world_events
 for select to authenticated using(exists(
  select 1 from public.nc_lobby_players m where m.lobby_id=nc_world_events.lobby_id and m.user_id=auth.uid()
 ));
revoke all on public.nc_worlds,public.nc_world_events from anon,authenticated;
grant select on public.nc_worlds,public.nc_world_events to authenticated;

create or replace function public.nc_world_bootstrap(p_lobby uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
 v_lobby public.nc_lobbies;
 v_world public.nc_worlds;
 v_countries jsonb;
 v_total integer;
 v_selected integer;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select * into v_lobby from public.nc_lobbies where id=p_lobby for update;
 if v_lobby.id is null or v_lobby.host_id<>auth.uid() then raise exception 'Only the lobby host can initialize the world'; end if;
 if v_lobby.status<>'started' then raise exception 'Lobby must be started first'; end if;
 select count(*),count(country_code),count(distinct upper(trim(country_code)))
 into v_total,v_selected
 from public.nc_lobby_players where lobby_id=p_lobby;
 if v_total<1 or v_total<>v_selected or v_total<>(
  select count(distinct upper(trim(country_code))) from public.nc_lobby_players where lobby_id=p_lobby
 ) then raise exception 'Every player must have one unique country'; end if;
 select jsonb_object_agg(upper(trim(country_code)),jsonb_build_object(
  'code',upper(trim(country_code)),'name',country_name,'owner_id',user_id,
  'treasury',1000,'trade_balance',0,
  'inventory',jsonb_build_object('oil',50,'gas',50,'iron',100,'grain',100,'food',100,'steel',40,'medicine',30,'electronics',20),
  'budget',jsonb_build_object('welfare',25,'infrastructure',20,'education',15,'health',15,'research',10,'reserve',15)
 )) into v_countries
 from public.nc_lobby_players where lobby_id=p_lobby;
 insert into public.nc_worlds(lobby_id,revision,state,updated_by)
 values(p_lobby,0,jsonb_build_object(
  'schema_version',1,
  'clock',jsonb_build_object('sim_minute',0,'paused',true,'speed',1),
  'countries',v_countries,
  'market',jsonb_build_object(
   'oil',jsonb_build_object('price',76),'gas',jsonb_build_object('price',59),
   'iron',jsonb_build_object('price',42),'grain',jsonb_build_object('price',16),
   'food',jsonb_build_object('price',38),'steel',jsonb_build_object('price',95),
   'medicine',jsonb_build_object('price',120),'electronics',jsonb_build_object('price',245)
  ),
  'alliances','[]'::jsonb,'resolutions','{}'::jsonb,'missions','[]'::jsonb,
  'fund',0,'history','[]'::jsonb
 ),auth.uid()) on conflict(lobby_id) do nothing;
 select * into v_world from public.nc_worlds where lobby_id=p_lobby;
 return jsonb_build_object('lobby_id',v_world.lobby_id,'revision',v_world.revision,'state',v_world.state);
end $$;

create or replace function public.nc_world_command(
 p_lobby uuid,
 p_expected_revision bigint,
 p_action text,
 p_payload jsonb default '{}'::jsonb
) returns jsonb language plpgsql security definer set search_path=public as $$
declare
 v_world public.nc_worlds;
 v_lobby public.nc_lobbies;
 v_country text;
 v_target text;
 v_action text:=coalesce(p_action,'');
 v_payload jsonb:=coalesce(p_payload,'{}'::jsonb);
 v_state jsonb;
 v_c jsonb;
 v_t jsonb;
 v_alliance jsonb;
 v_array jsonb;
 v_resolution jsonb;
 v_id text;
 v_name text;
 v_good text;
 v_amount numeric;
 v_quantity numeric;
 v_price numeric;
 v_total numeric;
 v_yes integer;
 v_veto boolean;
 v_members integer;
 v_pair record;
 v_clock jsonb;
 v_minute bigint;
 v_choice text;
 v_event jsonb;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select l.* into v_lobby from public.nc_lobbies l where l.id=p_lobby and l.status='started';
 select m.country_code into v_country from public.nc_lobby_players m where m.lobby_id=p_lobby and m.user_id=auth.uid();
 if v_lobby.id is null or v_country is null then raise exception 'You are not an active player in this started lobby'; end if;
 v_country:=upper(trim(v_country));
 select * into v_world from public.nc_worlds where lobby_id=p_lobby for update;
 if v_world.lobby_id is null then raise exception 'Shared world is not initialized; lobby host must initialize it'; end if;
 if v_world.revision<>p_expected_revision then raise exception 'REVISION_CONFLICT: current revision is %',v_world.revision; end if;
 v_state:=v_world.state;
 v_c:=v_state->'countries'->v_country;
 if v_c is null then raise exception 'Your country is not present in this world'; end if;
 v_clock:=v_state->'clock';
 v_minute:=coalesce((v_clock->>'sim_minute')::bigint,0);

 if v_action='transfer_gold' then
  v_target:=upper(trim(v_payload->>'target_country'));
  v_amount:=coalesce((v_payload->>'amount')::numeric,0);
  if v_target=v_country or v_state->'countries'->v_target is null then raise exception 'Invalid destination country'; end if;
  if v_amount<=0 or v_amount>100000000 then raise exception 'Invalid transfer amount'; end if;
  v_t:=v_state->'countries'->v_target;
  if coalesce((v_c->>'treasury')::numeric,0)<v_amount then raise exception 'Insufficient treasury'; end if;
  v_state:=jsonb_set(v_state,ARRAY['countries',v_country,'treasury'],to_jsonb((v_c->>'treasury')::numeric-v_amount),true);
  v_state:=jsonb_set(v_state,ARRAY['countries',v_target,'treasury'],to_jsonb(coalesce((v_t->>'treasury')::numeric,0)+v_amount),true);

 elsif v_action='trade_execute' then
  v_target:=upper(trim(v_payload->>'seller_country'));
  v_good:=lower(trim(v_payload->>'good'));
  v_quantity:=coalesce((v_payload->>'quantity')::numeric,0);
  if v_target=v_country or v_state->'countries'->v_target is null then raise exception 'Invalid trading partner'; end if;
  if v_good not in('oil','gas','iron','grain','food','steel','medicine','electronics') then raise exception 'Unsupported trade good'; end if;
  if v_quantity<=0 or v_quantity>10000 then raise exception 'Invalid trade quantity'; end if;
  v_t:=v_state->'countries'->v_target;
  v_price:=coalesce((v_state->'market'->v_good->>'price')::numeric,0);
  v_amount:=v_price*v_quantity;
  if coalesce((v_c->>'treasury')::numeric,0)<v_amount then raise exception 'Insufficient buyer treasury'; end if;
  if coalesce((v_t->'inventory'->>v_good)::numeric,0)<v_quantity then raise exception 'Seller inventory is insufficient'; end if;
  v_state:=jsonb_set(v_state,ARRAY['countries',v_country,'treasury'],to_jsonb((v_c->>'treasury')::numeric-v_amount),true);
  v_state:=jsonb_set(v_state,ARRAY['countries',v_target,'treasury'],to_jsonb(coalesce((v_t->>'treasury')::numeric,0)+v_amount),true);
  v_state:=jsonb_set(v_state,ARRAY['countries',v_target,'inventory',v_good],to_jsonb((v_t->'inventory'->>v_good)::numeric-v_quantity),true);
  v_state:=jsonb_set(v_state,ARRAY['countries',v_country,'inventory',v_good],to_jsonb(coalesce((v_c->'inventory'->>v_good)::numeric,0)+v_quantity),true);
  v_state:=jsonb_set(v_state,ARRAY['countries',v_country,'trade_balance'],to_jsonb(coalesce((v_c->>'trade_balance')::numeric,0)-v_amount),true);
  v_state:=jsonb_set(v_state,ARRAY['countries',v_target,'trade_balance'],to_jsonb(coalesce((v_t->>'trade_balance')::numeric,0)+v_amount),true);
  v_payload:=v_payload||jsonb_build_object('buyer_country',v_country,'seller_country',v_target,'unit_price',v_price,'total_price',v_amount);

 elsif v_action='budget_update' then
  if jsonb_typeof(v_payload->'budget')<>'object' then raise exception 'Budget object is required'; end if;
  select coalesce(sum(value::numeric),0) into v_total from jsonb_each_text(v_payload->'budget');
  if exists(select 1 from jsonb_each_text(v_payload->'budget') where key not in('welfare','infrastructure','education','health','research','reserve') or value::numeric<0 or value::numeric>100) or v_total>100 then
   raise exception 'Budget categories must be 0..100 and total at most 100';
  end if;
  v_state:=jsonb_set(v_state,ARRAY['countries',v_country,'budget'],v_payload->'budget',true);

 elsif v_action='alliance_create' then
  v_name:=left(trim(coalesce(v_payload->>'name','')),60);
  if char_length(v_name)<3 then raise exception 'Alliance name must contain at least 3 characters'; end if;
  v_id:=gen_random_uuid()::text;
  v_alliance:=jsonb_build_object('id',v_id,'name',v_name,'leader_country',v_country,'members',jsonb_build_array(v_country),'treasury',0,'created_minute',v_minute,'status','active');
  v_state:=jsonb_set(v_state,'{alliances}',coalesce(v_state->'alliances','[]'::jsonb)||jsonb_build_array(v_alliance),true);
  v_payload:=v_payload||jsonb_build_object('alliance_id',v_id,'name',v_name);

 elsif v_action='alliance_join' then
  v_id:=coalesce(v_payload->>'alliance_id','');
  if not exists(select 1 from jsonb_array_elements(coalesce(v_state->'alliances','[]'::jsonb)) as t(a) where a->>'id'=v_id and a->>'status'='active') then raise exception 'Alliance not found'; end if;
  if exists(select 1 from jsonb_array_elements(v_state->'alliances') as t(a) where a->>'id'=v_id and a->'members' ? v_country) then raise exception 'Already an alliance member'; end if;
  select jsonb_agg(case when a->>'id'=v_id then jsonb_set(a,'{members}',coalesce(a->'members','[]'::jsonb)||jsonb_build_array(v_country),true) else a end order by ord)
  into v_array from jsonb_array_elements(v_state->'alliances') with ordinality t(a,ord);
  v_state:=jsonb_set(v_state,'{alliances}',coalesce(v_array,'[]'::jsonb),true);

 elsif v_action='alliance_leave' then
  v_id:=coalesce(v_payload->>'alliance_id','');
  if not exists(select 1 from jsonb_array_elements(coalesce(v_state->'alliances','[]'::jsonb)) as t(a) where a->>'id'=v_id and a->'members' ? v_country) then raise exception 'Alliance membership not found'; end if;
  select jsonb_agg(case when a->>'id'=v_id then jsonb_set(a,'{members}',coalesce(a->'members','[]'::jsonb)-v_country,true) else a end order by ord)
  into v_array from jsonb_array_elements(v_state->'alliances') with ordinality t(a,ord);
  v_state:=jsonb_set(v_state,'{alliances}',coalesce(v_array,'[]'::jsonb),true);

 elsif v_action='alliance_contribute' then
  v_id:=coalesce(v_payload->>'alliance_id','');
  v_amount:=coalesce((v_payload->>'amount')::numeric,0);
  if v_amount<=0 or v_amount>10000000 then raise exception 'Invalid contribution'; end if;
  if coalesce((v_c->>'treasury')::numeric,0)<v_amount then raise exception 'Insufficient treasury'; end if;
  if not exists(select 1 from jsonb_array_elements(coalesce(v_state->'alliances','[]'::jsonb)) as t(a) where a->>'id'=v_id and a->'members' ? v_country) then raise exception 'You are not in this alliance'; end if;
  select jsonb_agg(case when a->>'id'=v_id then jsonb_set(a,'{treasury}',to_jsonb(coalesce((a->>'treasury')::numeric,0)+v_amount),true) else a end order by ord)
  into v_array from jsonb_array_elements(v_state->'alliances') with ordinality t(a,ord);
  v_state:=jsonb_set(v_state,'{alliances}',coalesce(v_array,'[]'::jsonb),true);
  v_state:=jsonb_set(v_state,ARRAY['countries',v_country,'treasury'],to_jsonb((v_c->>'treasury')::numeric-v_amount),true);

 elsif v_action='un_propose' then
  v_name:=left(trim(coalesce(v_payload->>'title','')),110);
  if char_length(v_name)<4 then raise exception 'Resolution title is too short'; end if;
  if coalesce((v_c->>'treasury')::numeric,0)<75 then raise exception 'A filing fee of 75 gold is required'; end if;
  v_id:=gen_random_uuid()::text;
  v_choice:=case when v_payload->>'chamber'='council' then 'council' else 'assembly' end;
  v_resolution:=jsonb_build_object('id',v_id,'title',v_name,'body',left(coalesce(v_payload->>'body',''),4000),
   'category',coalesce(v_payload->>'category','development'),'chamber',v_choice,'proposer',v_country,
   'created_minute',v_minute,'deadline_minute',v_minute+2880,'status','pending',
   'votes',jsonb_build_object(v_country,'yes'));
  v_state:=jsonb_set(v_state,ARRAY['countries',v_country,'treasury'],to_jsonb((v_c->>'treasury')::numeric-75),true);
  v_state:=jsonb_set(v_state,ARRAY['resolutions',v_id],v_resolution,true);
  v_payload:=v_payload||jsonb_build_object('resolution_id',v_id,'title',v_name,'chamber',v_choice);

 elsif v_action='un_vote' then
  v_id:=coalesce(v_payload->>'resolution_id','');
  v_choice:=coalesce(v_payload->>'choice','');
  v_resolution:=v_state->'resolutions'->v_id;
  if v_resolution is null or v_resolution->>'status'<>'pending' then raise exception 'Resolution is not open'; end if;
  if coalesce((v_resolution->'votes'->>v_country),'')<>'' then raise exception 'Your country has already voted'; end if;
  if v_choice not in('yes','no','abstain','veto') then raise exception 'Invalid vote'; end if;
  if v_choice='veto' and (v_resolution->>'chamber'<>'council' or (v_country not in('US','CN','RU','FR','GB') and coalesce(v_c->>'name','') not in('ایالات متحده آمریکا','چین','روسیه','فرانسه','بریتانیا','انگلستان'))) then raise exception 'Only a permanent council member may veto'; end if;
  v_state:=jsonb_set(v_state,ARRAY['resolutions',v_id,'votes',v_country],to_jsonb(v_choice),true);

 elsif v_action='un_mediation' then
  v_target:=upper(trim(v_payload->>'target_country'));
  if v_target=v_country or v_state->'countries'->v_target is null then raise exception 'Select another participating country'; end if;
  if coalesce((v_c->>'treasury')::numeric,0)<50 then raise exception 'Mediation request costs 50 gold'; end if;
  v_state:=jsonb_set(v_state,ARRAY['countries',v_country,'treasury'],to_jsonb((v_c->>'treasury')::numeric-50),true);
  v_state:=jsonb_set(v_state,'{missions}',coalesce(v_state->'missions','[]'::jsonb)||jsonb_build_array(jsonb_build_object(
   'id',gen_random_uuid()::text,'type','mediation','from',v_country,'target',v_target,'progress',0,'status','active','created_minute',v_minute
  )),true);

 elsif v_action='un_fund_allocate' then
  v_target:=upper(trim(v_payload->>'target_country'));
  if v_state->'countries'->v_target is null then raise exception 'Target country not found'; end if;
  if coalesce((v_state->>'fund')::numeric,0)<60 then raise exception 'The shared humanitarian fund needs 60 gold'; end if;
  v_state:=jsonb_set(v_state,'{fund}',to_jsonb((v_state->>'fund')::numeric-60),true);
  v_state:=jsonb_set(v_state,'{missions}',coalesce(v_state->'missions','[]'::jsonb)||jsonb_build_array(jsonb_build_object(
   'id',gen_random_uuid()::text,'type','humanitarian','target',v_target,'progress',0,'status','active','created_minute',v_minute
  )),true);

 elsif v_action='clock_set' then
  if v_lobby.host_id<>auth.uid() then raise exception 'Only the lobby host controls the shared clock'; end if;
  if coalesce((v_payload->>'speed')::integer,1) not in(1,2,4,8) then raise exception 'Speed must be 1, 2, 4 or 8'; end if;
  v_clock:=jsonb_set(v_clock,'{paused}',to_jsonb(coalesce((v_payload->>'paused')::boolean,true)),true);
  v_clock:=jsonb_set(v_clock,'{speed}',to_jsonb(coalesce((v_payload->>'speed')::integer,1)),true);
  v_state:=jsonb_set(v_state,'{clock}',v_clock,true);

 elsif v_action='tick' then
  if v_lobby.host_id<>auth.uid() then raise exception 'Only the lobby host advances shared time'; end if;
  if coalesce((v_clock->>'paused')::boolean,true) then raise exception 'Shared clock is paused'; end if;
  v_amount:=coalesce((v_payload->>'minutes')::numeric,1);
  if v_amount<1 or v_amount>40 or trunc(v_amount)<>v_amount then raise exception 'Tick must be 1..40 simulation minutes'; end if;
  v_minute:=v_minute+v_amount::bigint;
  v_clock:=jsonb_set(v_clock,'{sim_minute}',to_jsonb(v_minute),true);
  v_state:=jsonb_set(v_state,'{clock}',v_clock,true);
  select count(*) into v_members from jsonb_object_keys(v_state->'countries');
  for v_pair in select key,value from jsonb_each(coalesce(v_state->'resolutions','{}'::jsonb)) loop
   v_resolution:=v_pair.value;
   if v_resolution->>'status'='pending' and (v_resolution->>'deadline_minute')::bigint<=v_minute then
    select count(*) into v_yes from jsonb_each_text(coalesce(v_resolution->'votes','{}'::jsonb)) where value='yes';
    select exists(select 1 from jsonb_each_text(coalesce(v_resolution->'votes','{}'::jsonb)) where value='veto') into v_veto;
    if v_resolution->>'chamber'='council' then
     v_choice:=case when v_veto then 'rejected_veto' when v_yes>=greatest(1,ceil(v_members*0.66)) then 'adopted' else 'rejected' end;
    else
     v_choice:=case when v_yes>v_members/2.0 then 'adopted' else 'rejected' end;
    end if;
    v_resolution:=jsonb_set(v_resolution,'{status}',to_jsonb(v_choice),true);
    v_state:=jsonb_set(v_state,ARRAY['resolutions',v_pair.key],v_resolution,true);
    if v_choice='adopted' then
     if v_resolution->>'category'='humanitarian' then v_state:=jsonb_set(v_state,'{fund}',to_jsonb(coalesce((v_state->>'fund')::numeric,0)+80),true); end if;
     v_state:=jsonb_set(v_state,'{missions}',coalesce(v_state->'missions','[]'::jsonb)||jsonb_build_array(jsonb_build_object(
      'id',gen_random_uuid()::text,'type',coalesce(v_resolution->>'category','development'),'title',v_resolution->>'title',
      'target',null,'progress',0,'status','active','created_minute',v_minute
     )),true);
    end if;
   end if;
  end loop;
  select coalesce(jsonb_agg(case when m->>'status'='active' then
   jsonb_set(jsonb_set(m,'{progress}',to_jsonb(least(100,coalesce((m->>'progress')::integer,0)+5)),true),'{status}',to_jsonb(case when coalesce((m->>'progress')::integer,0)+5>=100 then 'completed' else 'active' end),true)
   else m end order by ord),'[]'::jsonb) into v_array
  from jsonb_array_elements(coalesce(v_state->'missions','[]'::jsonb)) with ordinality t(m,ord);
  v_state:=jsonb_set(v_state,'{missions}',coalesce(v_array,'[]'::jsonb),true);
  v_event:=jsonb_build_object('sim_minute',v_minute);

 else
  raise exception 'Unsupported shared-world action: %',v_action;
 end if;

 update public.nc_worlds set revision=revision+1,state=v_state,updated_by=auth.uid(),updated_at=now()
 where lobby_id=p_lobby returning * into v_world;
 insert into public.nc_world_events(lobby_id,revision,actor_id,country_code,event_type,payload)
 values(p_lobby,v_world.revision,auth.uid(),v_country,v_action,coalesce(v_event,v_payload));
 return jsonb_build_object('lobby_id',v_world.lobby_id,'revision',v_world.revision,'state',v_world.state);
end $$;

revoke all on function public.nc_world_bootstrap(uuid) from public;
revoke all on function public.nc_world_command(uuid,bigint,text,jsonb) from public;
grant execute on function public.nc_world_bootstrap(uuid),public.nc_world_command(uuid,bigint,text,jsonb) to authenticated;

do $$
begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='nc_worlds') then
   alter publication supabase_realtime add table public.nc_worlds;
  end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='nc_world_events') then
   alter publication supabase_realtime add table public.nc_world_events;
  end if;
 end if;
end $$;
notify pgrst,'reload schema';
