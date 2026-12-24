-- Business rules, multi-step operations and the audit trail.
-- Errors raised for users use SQLSTATE HS001 (rule broken), HS002 (scheduling conflict),
-- HS003 (not allowed) and HS004 (not found). The API turns them into HTTP responses.

-- ---------------------------------------------------------------- identity ---
create function public.is_system_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'system_admin' and p.status = 'Active');
$$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.status = 'Active');
$$;

create function public.manages_competition(p_competition_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
    join public.competition_managers cm on cm.manager_id = p.id
    where p.id = (select auth.uid()) and p.role = 'league_manager' and p.status = 'Active'
      and cm.competition_id = p_competition_id);
$$;

create function public.manages_team(p_team_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.teams t
    where t.id = p_team_id and public.manages_competition(t.competition_id));
$$;

create function public.public_portal_open() returns boolean
language sql stable security definer set search_path = '' as $$
  select public_portal_enabled from public.system_settings;
$$;

-- ------------------------------------------------------------------- teams ---
create function public.enforce_team_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s public.system_settings;
begin
  if tg_op = 'INSERT' or new.total_players is distinct from old.total_players then
    select * into s from public.system_settings;
    if new.total_players not between s.min_players_per_team and s.max_players_per_team then
      raise exception 'Total players must be between % and %.', s.min_players_per_team, s.max_players_per_team
        using errcode = 'HS001';
    end if;
  end if;
  if tg_op = 'UPDATE' and old.status = 'Approved' and new.status <> 'Approved' and exists (
    select 1 from public.fixtures f
    where (f.home_team_id = new.id or f.away_team_id = new.id) and f.status <> 'Cancelled'
  ) then
    raise exception '% has matches on the schedule. Cancel them before changing its approval.', new.name
      using errcode = 'HS001';
  end if;
  return new;
end $$;
create trigger teams_rules before insert or update on public.teams
  for each row execute function public.enforce_team_rules();

-- Registers or edits a team together with its coach records, all or nothing.
create function public.save_team(p_team_id uuid, p_team jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_id uuid := p_team_id;
  v_assistant text := nullif(btrim(p_team ->> 'assistantCoachName'), '');
begin
  if v_id is null then
    insert into public.teams (competition_id, district_id, name, short_code, logo_primary, logo_secondary,
      division, total_players, squad, registration_date, status)
    values ((p_team ->> 'competitionId')::uuid, (p_team ->> 'districtId')::uuid, btrim(p_team ->> 'name'),
      p_team ->> 'shortCode', p_team ->> 'logoPrimary', p_team ->> 'logoSecondary',
      (p_team ->> 'division')::public.team_division, (p_team ->> 'totalPlayers')::int,
      nullif(p_team -> 'squad', 'null'::jsonb), (p_team ->> 'registrationDate')::date,
      (p_team ->> 'status')::public.team_status)
    returning id into v_id;
  else
    update public.teams set
      district_id = (p_team ->> 'districtId')::uuid, name = btrim(p_team ->> 'name'),
      short_code = p_team ->> 'shortCode', logo_primary = p_team ->> 'logoPrimary',
      logo_secondary = p_team ->> 'logoSecondary', division = (p_team ->> 'division')::public.team_division,
      total_players = (p_team ->> 'totalPlayers')::int, squad = nullif(p_team -> 'squad', 'null'::jsonb),
      registration_date = (p_team ->> 'registrationDate')::date,
      status = (p_team ->> 'status')::public.team_status
    where id = v_id;
    if not found then raise exception 'Team not found.' using errcode = 'HS004'; end if;
  end if;

  insert into public.coaches (team_id, role, full_name, phone)
  values (v_id, 'Head Coach', btrim(p_team ->> 'headCoachName'), btrim(p_team ->> 'headCoachPhone'))
  on conflict (team_id) where role = 'Head Coach'
  do update set full_name = excluded.full_name, phone = excluded.phone
  where (coaches.full_name, coaches.phone) is distinct from (excluded.full_name, excluded.phone);

  if v_assistant is not null and not exists (
    select 1 from public.coaches c
    where c.team_id = v_id and c.role = 'Assistant Coach' and lower(c.full_name) = lower(v_assistant)
  ) then
    -- The form edits the first assistant. Further assistants are managed in the coach directory.
    update public.coaches set full_name = v_assistant where id = (
      select id from public.coaches where team_id = v_id and role = 'Assistant Coach'
      order by created_at, id limit 1);
    if not found then
      insert into public.coaches (team_id, role, full_name) values (v_id, 'Assistant Coach', v_assistant);
    end if;
  end if;
  return v_id;
end $$;

-- ---------------------------------------------------------------- fixtures ---
create function public.enforce_fixture_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  s public.system_settings;
  v_stadium public.stadiums;
  v_books boolean := new.status not in ('Postponed', 'Cancelled');
  v_moved boolean := tg_op = 'INSERT'
    or new.kickoff_at is distinct from old.kickoff_at
    or new.stadium_id is distinct from old.stadium_id
    or (old.status in ('Postponed', 'Cancelled') and new.status not in ('Postponed', 'Cancelled'));
  v_clash text;
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' then
    if (new.home_team_id, new.away_team_id, new.competition_id)
       is distinct from (old.home_team_id, old.away_team_id, old.competition_id) then
      raise exception 'The teams of an existing fixture cannot be changed.' using errcode = 'HS001';
    end if;
    if old.status = 'Played' and (new.status <> 'Played' or v_moved) then
      raise exception 'This match has a confirmed result and can no longer be rescheduled.' using errcode = 'HS001';
    end if;
  end if;
  if not v_moved then
    new.slot := old.slot;
    return new;
  end if;

  select * into s from public.system_settings;
  new.slot := tstzrange(new.kickoff_at,
    new.kickoff_at + make_interval(mins => s.match_duration_minutes + s.min_buffer_minutes));

  if (select count(*) from public.teams t
      where t.id in (new.home_team_id, new.away_team_id) and t.status = 'Approved') < 2 then
    raise exception 'Only approved teams can be scheduled.' using errcode = 'HS001';
  end if;
  if not v_books then return new; end if;

  select * into v_stadium from public.stadiums where id = new.stadium_id;
  if v_stadium.status = 'Maintenance' then
    raise exception '% is under maintenance and cannot host matches.', v_stadium.name using errcode = 'HS002';
  end if;

  -- Serialise bookings per team, in a fixed order, so two requests cannot both pass the check.
  perform pg_advisory_xact_lock(hashtextextended(least(new.home_team_id, new.away_team_id)::text, 0));
  perform pg_advisory_xact_lock(hashtextextended(greatest(new.home_team_id, new.away_team_id)::text, 0));
  select h.name || ' vs ' || a.name into v_clash
  from public.fixtures f
  join public.teams h on h.id = f.home_team_id
  join public.teams a on a.id = f.away_team_id
  where f.id <> new.id and f.status not in ('Postponed', 'Cancelled') and f.slot && new.slot
    and (f.home_team_id in (new.home_team_id, new.away_team_id)
      or f.away_team_id in (new.home_team_id, new.away_team_id))
  limit 1;
  if v_clash is not null then
    raise exception 'A team in this fixture already plays at that time (%).', v_clash using errcode = 'HS002';
  end if;
  return new;
end $$;
create trigger fixtures_rules before insert or update on public.fixtures
  for each row execute function public.enforce_fixture_rules();

-- Explains conflicts before saving and offers free kickoff times and stadiums.
create function public.check_fixture_conflicts(
  p_home_team_id uuid, p_away_team_id uuid, p_stadium_id uuid, p_kickoff_at timestamptz, p_fixture_id uuid default null
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s public.system_settings;
  v_len interval;
  v_slot tstzrange;
  v_team jsonb;
  v_stadium jsonb;
  v_slots jsonb;
  v_free jsonb;
  v_day timestamp := date_trunc('day', p_kickoff_at at time zone 'Africa/Mogadishu');
begin
  if not public.is_staff() then raise exception 'Not allowed.' using errcode = 'HS003'; end if;
  select * into s from public.system_settings;
  v_len := make_interval(mins => s.match_duration_minutes + s.min_buffer_minutes);
  v_slot := tstzrange(p_kickoff_at, p_kickoff_at + v_len);

  select coalesce(jsonb_agg(format('%s already plays at %s (%s vs %s).', t.name,
      to_char(f.kickoff_at at time zone 'Africa/Mogadishu', 'HH24:MI'), h.name, a.name)), '[]')
    into v_team
  from public.fixtures f
  join public.teams h on h.id = f.home_team_id
  join public.teams a on a.id = f.away_team_id
  join public.teams t on t.id in (f.home_team_id, f.away_team_id) and t.id in (p_home_team_id, p_away_team_id)
  where f.id is distinct from p_fixture_id and f.status not in ('Postponed', 'Cancelled') and f.slot && v_slot;

  select coalesce(jsonb_agg(m), '[]') into v_stadium from (
    select format('%s already hosts %s vs %s at %s.', st.name, h.name, a.name,
      to_char(f.kickoff_at at time zone 'Africa/Mogadishu', 'HH24:MI')) as m
    from public.fixtures f
    join public.stadiums st on st.id = f.stadium_id
    join public.teams h on h.id = f.home_team_id
    join public.teams a on a.id = f.away_team_id
    where f.stadium_id = p_stadium_id and f.id is distinct from p_fixture_id
      and f.status not in ('Postponed', 'Cancelled') and f.slot && v_slot
    union all
    select format('%s is under maintenance and cannot host matches.', st.name)
    from public.stadiums st where st.id = p_stadium_id and st.status = 'Maintenance'
  ) x;

  select coalesce(jsonb_agg(to_char(c.k, 'HH24:MI') order by c.k), '[]') into v_slots from (
    select g.k from generate_series(v_day + interval '15 hours', v_day + interval '22 hours 30 minutes', interval '30 minutes') as g(k)
    where not exists (
      select 1 from public.fixtures f
      where f.id is distinct from p_fixture_id and f.status not in ('Postponed', 'Cancelled')
        and f.slot && tstzrange(g.k at time zone 'Africa/Mogadishu', (g.k at time zone 'Africa/Mogadishu') + v_len)
        and (f.stadium_id = p_stadium_id
          or f.home_team_id in (p_home_team_id, p_away_team_id)
          or f.away_team_id in (p_home_team_id, p_away_team_id)))
    order by abs(extract(epoch from (g.k at time zone 'Africa/Mogadishu') - p_kickoff_at)) limit 6
  ) c;

  select coalesce(jsonb_agg(st.id order by st.name), '[]') into v_free
  from public.stadiums st
  where st.status <> 'Maintenance' and not exists (
    select 1 from public.fixtures f where f.stadium_id = st.id and f.id is distinct from p_fixture_id
      and f.status not in ('Postponed', 'Cancelled') and f.slot && v_slot);

  return jsonb_build_object(
    'hasConflict', jsonb_array_length(v_team) + jsonb_array_length(v_stadium) > 0,
    'teamConflicts', v_team, 'stadiumConflicts', v_stadium,
    'suggestedSlots', v_slots, 'availableStadiumIds', v_free);
end $$;

-- When each stadium is taken, across every competition, without revealing who plays.
create function public.stadium_bookings(p_from timestamptz, p_to timestamptz)
returns table (stadium_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select f.stadium_id, lower(f.slot), upper(f.slot) from public.fixtures f
  where public.is_staff() and f.status not in ('Postponed', 'Cancelled') and f.slot && tstzrange(p_from, p_to);
$$;

-- Saves one or many fixtures (and group assignments) in a single transaction.
create function public.create_fixtures(p_competition_id uuid, p_fixtures jsonb, p_groups jsonb default '{}') returns integer
language plpgsql set search_path = '' as $$
declare v_count integer;
begin
  update public.teams t set group_name = g.value
  from jsonb_each_text(p_groups) g
  where t.id = g.key::uuid and t.competition_id = p_competition_id;

  insert into public.fixtures (competition_id, round, stage, home_team_id, away_team_id, stadium_id,
    kickoff_at, slot, status, referee, lineup)
  select p_competition_id, btrim(f ->> 'round'), (f ->> 'stage')::public.match_stage,
    (f ->> 'homeTeamId')::uuid, (f ->> 'awayTeamId')::uuid, (f ->> 'stadiumId')::uuid,
    (f ->> 'kickoffAt')::timestamptz, tstzrange((f ->> 'kickoffAt')::timestamptz, null),
    coalesce((f ->> 'status')::public.match_status, 'Scheduled'),
    nullif(btrim(f ->> 'referee'), ''), nullif(f -> 'lineup', 'null'::jsonb)
  from jsonb_array_elements(p_fixtures) f;
  get diagnostics v_count = row_count;
  return v_count;
end $$;

-- Changes a fixture and, when asked, publishes the matching public notice with it.
create function public.update_fixture_schedule(
  p_fixture_id uuid, p_kickoff_at timestamptz, p_stadium_id uuid, p_status public.match_status,
  p_referee text, p_change_reason text, p_lineup jsonb, p_publish boolean
) returns void
language plpgsql set search_path = '' as $$
declare
  o public.fixtures;
  v_names text;
  v_stadium text;
  v_text text;
begin
  select * into o from public.fixtures where id = p_fixture_id for update;
  if not found then raise exception 'Fixture not found.' using errcode = 'HS004'; end if;
  update public.fixtures set kickoff_at = p_kickoff_at, stadium_id = p_stadium_id, status = p_status,
    referee = nullif(btrim(p_referee), ''), change_reason = nullif(btrim(p_change_reason), ''),
    lineup = nullif(p_lineup, 'null'::jsonb)
  where id = p_fixture_id;
  if not found then raise exception 'You cannot change this fixture.' using errcode = 'HS003'; end if;

  -- Editing only the line-up or referee is not a schedule change, so it publishes nothing.
  if p_publish and ((o.kickoff_at, o.stadium_id) is distinct from (p_kickoff_at, p_stadium_id)
      or (o.status is distinct from p_status and (p_status in ('Postponed', 'Cancelled') or o.status in ('Postponed', 'Cancelled')))) then
    select h.name || ' vs ' || a.name into v_names from public.teams h, public.teams a
      where h.id = o.home_team_id and a.id = o.away_team_id;
    select name into v_stadium from public.stadiums where id = p_stadium_id;
    v_text := case p_status
      when 'Postponed' then format('%s (%s) has been postponed. A new date will be announced.', v_names, o.round)
      when 'Cancelled' then format('%s (%s) has been cancelled.', v_names, o.round)
      else format('%s (%s) will now be played on %s at %s, %s.', v_names, o.round,
        to_char(p_kickoff_at at time zone 'Africa/Mogadishu', 'FMDD FMMonth YYYY'),
        to_char(p_kickoff_at at time zone 'Africa/Mogadishu', 'HH24:MI'), v_stadium) end;
    if nullif(btrim(p_change_reason), '') is not null then
      v_text := v_text || ' Reason: ' || btrim(p_change_reason);
    end if;
    insert into public.announcements (competition_id, fixture_id, title, category, content, status)
    values (o.competition_id, o.id, 'Fixture change: ' || v_names, 'Fixture Change', v_text, 'Published');
  end if;
end $$;

-- The only way to record a score. Standings are derived from the rows it writes.
create function public.confirm_match_result(p_fixture_id uuid, p_result jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  f public.fixtures;
  v_home int := (p_result ->> 'homeScore')::int;
  v_away int := (p_result ->> 'awayScore')::int;
  v_goals jsonb := coalesce(p_result -> 'goalScorers', '[]');
  v_motm text := nullif(btrim(p_result ->> 'motmName'), '');
begin
  select * into f from public.fixtures where id = p_fixture_id for update;
  if not found then raise exception 'Fixture not found.' using errcode = 'HS004'; end if;
  if not public.manages_competition(f.competition_id) then
    raise exception 'You can only record results in your assigned competitions.' using errcode = 'HS003';
  end if;
  if f.status in ('Postponed', 'Cancelled') then
    raise exception 'A % match cannot have a result.', lower(f.status::text) using errcode = 'HS001';
  end if;
  if f.kickoff_at > now() then
    raise exception 'A result can be recorded only after kickoff.' using errcode = 'HS001';
  end if;
  if exists (select 1 from jsonb_array_elements(v_goals) g
             where (g ->> 'teamId')::uuid not in (f.home_team_id, f.away_team_id)) then
    raise exception 'Goal scorers must belong to one of the two teams.' using errcode = 'HS001';
  end if;
  if (select count(*) from jsonb_array_elements(v_goals) g where (g ->> 'teamId')::uuid = f.home_team_id) > v_home
     or (select count(*) from jsonb_array_elements(v_goals) g where (g ->> 'teamId')::uuid = f.away_team_id) > v_away then
    raise exception 'There are more goal scorers than goals for one of the teams.' using errcode = 'HS001';
  end if;
  if f.stage = 'Knockout' and v_home = v_away and p_result ->> 'homePenalties' is null then
    raise exception 'A knockout match needs a winner. Enter the penalty shoot-out score.' using errcode = 'HS001';
  end if;

  update public.fixtures set
    status = 'Played', home_score = v_home, away_score = v_away,
    home_penalties = case when f.stage = 'Knockout' and v_home = v_away then (p_result ->> 'homePenalties')::int end,
    away_penalties = case when f.stage = 'Knockout' and v_home = v_away then (p_result ->> 'awayPenalties')::int end,
    motm_name = v_motm,
    motm_team_id = case when v_motm is not null then (p_result ->> 'motmTeamId')::uuid end,
    motm_jersey = case when v_motm is not null then nullif(btrim(p_result ->> 'motmJersey'), '') end,
    referee = nullif(btrim(p_result ->> 'referee'), ''),
    match_notes = nullif(btrim(p_result ->> 'matchNotes'), '')
  where id = p_fixture_id;
  delete from public.goals where fixture_id = p_fixture_id;
  insert into public.goals (fixture_id, team_id, player_name, minute)
  select p_fixture_id, (g ->> 'teamId')::uuid, btrim(g ->> 'playerName'), (g ->> 'minute')::int
  from jsonb_array_elements(v_goals) g;
end $$;

-- -------------------------------------------------- discipline and notices ---
create function public.enforce_disciplinary_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
declare f public.fixtures;
begin
  select * into f from public.fixtures where id = new.fixture_id;
  if new.competition_id <> f.competition_id or new.team_id not in (f.home_team_id, f.away_team_id) then
    raise exception 'The card must belong to a team in the selected match.' using errcode = 'HS001';
  end if;
  if f.status not in ('Live', 'Played') and f.kickoff_at > now() then
    raise exception 'Cards can be recorded only after kickoff.' using errcode = 'HS001';
  end if;
  return new;
end $$;
create trigger disciplinary_rules before insert or update on public.disciplinary_records
  for each row execute function public.enforce_disciplinary_rules();

create function public.prepare_announcement() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.author_name := coalesce((select full_name from public.profiles where id = auth.uid()), nullif(new.author_name, ''), 'HargeisaScore');
  else
    new.author_name := old.author_name;
  end if;
  -- The publication date is the first publication, not the latest edit.
  if new.status = 'Published' then
    new.published_at := coalesce(case when tg_op = 'UPDATE' then old.published_at end, new.published_at, now());
  else
    new.published_at := null;
  end if;
  return new;
end $$;
create trigger announcements_prepare before insert or update on public.announcements
  for each row execute function public.prepare_announcement();

create function public.add_default_suspension_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.suspension_rules (competition_id) values (new.id);
  return new;
end $$;
create trigger competitions_suspension_rules after insert on public.competitions
  for each row execute function public.add_default_suspension_rules();

-- ---------------------------------------------------- administrative saves ---
create function public.save_competition(p_id uuid, p_data jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare v_id uuid := p_id;
begin
  if not public.is_system_admin() then raise exception 'Not allowed.' using errcode = 'HS003'; end if;
  if v_id is null then
    insert into public.competitions (name, season, format, status, start_date, end_date, description)
    values (btrim(p_data ->> 'name'), btrim(p_data ->> 'season'), (p_data ->> 'format')::public.competition_format,
      (p_data ->> 'status')::public.competition_status, (p_data ->> 'startDate')::date,
      (p_data ->> 'endDate')::date, btrim(p_data ->> 'description')) returning id into v_id;
  else
    update public.competitions set name = btrim(p_data ->> 'name'), season = btrim(p_data ->> 'season'),
      format = (p_data ->> 'format')::public.competition_format,
      status = (p_data ->> 'status')::public.competition_status,
      start_date = (p_data ->> 'startDate')::date, end_date = (p_data ->> 'endDate')::date,
      description = btrim(p_data ->> 'description') where id = v_id;
    if not found then raise exception 'Competition not found.' using errcode = 'HS004'; end if;
  end if;
  delete from public.competition_districts where competition_id = v_id;
  insert into public.competition_districts select v_id, x::uuid from jsonb_array_elements_text(p_data -> 'districtIds') x;
  delete from public.competition_managers where competition_id = v_id;
  insert into public.competition_managers select v_id, x::uuid from jsonb_array_elements_text(p_data -> 'managerIds') x;
  return v_id;
end $$;

create function public.save_stadium(p_id uuid, p_stadium jsonb, p_contact jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare v_id uuid := p_id;
begin
  if not public.is_system_admin() then raise exception 'Not allowed.' using errcode = 'HS003'; end if;
  if v_id is null then
    insert into public.stadiums (name, district_id, location, capacity, surface, floodlights, status)
    values (btrim(p_stadium ->> 'name'), (p_stadium ->> 'districtId')::uuid, btrim(p_stadium ->> 'location'),
      (p_stadium ->> 'capacity')::int, (p_stadium ->> 'surface')::public.playing_surface,
      (p_stadium ->> 'floodlights')::boolean, (p_stadium ->> 'status')::public.stadium_status) returning id into v_id;
  else
    update public.stadiums set name = btrim(p_stadium ->> 'name'), district_id = (p_stadium ->> 'districtId')::uuid,
      location = btrim(p_stadium ->> 'location'), capacity = (p_stadium ->> 'capacity')::int,
      surface = (p_stadium ->> 'surface')::public.playing_surface,
      floodlights = (p_stadium ->> 'floodlights')::boolean,
      status = (p_stadium ->> 'status')::public.stadium_status where id = v_id;
    if not found then raise exception 'Stadium not found.' using errcode = 'HS004'; end if;
  end if;
  if p_contact is null or p_contact = 'null'::jsonb then
    delete from public.stadium_contacts where stadium_id = v_id;
  else
    insert into public.stadium_contacts (stadium_id, full_name, email, phone, status)
    values (v_id, btrim(p_contact ->> 'fullName'), btrim(p_contact ->> 'email'), btrim(p_contact ->> 'phone'),
      (p_contact ->> 'status')::public.account_status)
    on conflict (stadium_id) do update set full_name = excluded.full_name, email = excluded.email,
      phone = excluded.phone, status = excluded.status, updated_at = now();
  end if;
  return v_id;
end $$;

-- p_is_new inserts the profile for an auth user that the server has just created.
create function public.save_manager(p_id uuid, p_data jsonb, p_is_new boolean) returns void
language plpgsql set search_path = '' as $$
begin
  if not public.is_system_admin() then raise exception 'Not allowed.' using errcode = 'HS003'; end if;
  if p_is_new then
    insert into public.profiles (id, role, full_name, email, phone, status)
    values (p_id, 'league_manager', btrim(p_data ->> 'fullName'), lower(btrim(p_data ->> 'email')),
      btrim(p_data ->> 'phone'), (p_data ->> 'status')::public.account_status);
  else
    update public.profiles set full_name = btrim(p_data ->> 'fullName'), email = lower(btrim(p_data ->> 'email')),
      phone = btrim(p_data ->> 'phone'), status = (p_data ->> 'status')::public.account_status
    where id = p_id and role = 'league_manager';
    if not found then raise exception 'League Manager not found.' using errcode = 'HS004'; end if;
  end if;
  delete from public.manager_districts where manager_id = p_id;
  insert into public.manager_districts select p_id, x::uuid from jsonb_array_elements_text(p_data -> 'districtIds') x;
  delete from public.competition_managers where manager_id = p_id;
  insert into public.competition_managers select x::uuid, p_id from jsonb_array_elements_text(p_data -> 'competitionIds') x;
end $$;

-- -------------------------------------------------------------- audit trail ---
create function public.write_activity(p_action text, p_record text, p_category public.activity_category) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.profiles;
begin
  select * into p from public.profiles where id = auth.uid();
  insert into public.activity_logs (actor_id, actor_name, actor_role, action, affected_record, category)
  values (p.id, coalesce(p.full_name, 'System'),
    case p.role when 'system_admin' then 'System Admin' when 'league_manager' then 'League Manager' else 'System' end,
    p_action, p_record, p_category);
end $$;

create function public.audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  r jsonb := coalesce(n, o);
  v_verb text := case tg_op when 'INSERT' then 'Created' when 'UPDATE' then 'Updated' else 'Removed' end;
  v_match text;
begin
  if tg_op = 'UPDATE' and n - 'updated_at' = o - 'updated_at' then return null; end if;
  case tg_table_name
    when 'profiles' then
      if tg_op = 'UPDATE' and n ->> 'status' <> o ->> 'status' then
        perform public.write_activity('Set account status to ' || (n ->> 'status'), r ->> 'full_name', 'Manager');
      elsif tg_op = 'UPDATE' and n ->> 'last_password_reset' is distinct from o ->> 'last_password_reset' then
        perform public.write_activity('Initiated password reset', r ->> 'full_name', 'Manager');
      else
        perform public.write_activity(case tg_op when 'INSERT' then 'Registered staff account' else v_verb || ' staff account' end, r ->> 'full_name', 'Manager');
      end if;
    when 'competition_managers' then
      perform public.write_activity(case tg_op when 'INSERT' then 'Assigned competition' else 'Unassigned competition' end,
        coalesce((select full_name from public.profiles where id = (r ->> 'manager_id')::uuid), 'League Manager') || ': ' ||
        coalesce((select name from public.competitions where id = (r ->> 'competition_id')::uuid), 'competition'), 'Manager');
    when 'districts' then perform public.write_activity(v_verb || ' district', r ->> 'name', 'System');
    when 'stadiums' then perform public.write_activity(v_verb || ' stadium', r ->> 'name', 'Stadium');
    when 'stadium_contacts' then
      perform public.write_activity(v_verb || ' stadium contact', r ->> 'full_name', 'Stadium');
    when 'competitions' then perform public.write_activity(v_verb || ' competition', r ->> 'name', 'Competition');
    when 'teams' then
      if tg_op = 'UPDATE' and n ->> 'status' <> o ->> 'status' then
        perform public.write_activity('Set team status to ' || (n ->> 'status'), r ->> 'name', 'Team');
      elsif tg_op = 'UPDATE' and n - 'group_name' = o - 'group_name' then
        perform public.write_activity('Placed team in ' || coalesce(n ->> 'group_name', 'no group'), r ->> 'name', 'Team');
      else
        perform public.write_activity(case tg_op when 'INSERT' then 'Registered team' else v_verb || ' team' end, r ->> 'name', 'Team');
      end if;
    when 'coaches' then perform public.write_activity(v_verb || ' coach record', r ->> 'full_name', 'Team');
    when 'fixtures' then
      select h.name || ' vs ' || a.name into v_match from public.teams h, public.teams a
        where h.id = (r ->> 'home_team_id')::uuid and a.id = (r ->> 'away_team_id')::uuid;
      if tg_op = 'UPDATE' and n ->> 'status' = 'Played' then
        perform public.write_activity(case when o ->> 'status' = 'Played' then 'Corrected result to ' else 'Confirmed result ' end
          || (n ->> 'home_score') || '-' || (n ->> 'away_score'), v_match, 'Result');
      elsif tg_op = 'UPDATE' and n ->> 'status' <> o ->> 'status' then
        perform public.write_activity('Set match status to ' || (n ->> 'status'), v_match, 'Fixture');
      elsif tg_op = 'UPDATE' and n ->> 'kickoff_at' <> o ->> 'kickoff_at' then
        perform public.write_activity('Rescheduled fixture', v_match, 'Fixture');
      else
        perform public.write_activity(case tg_op when 'INSERT' then 'Scheduled fixture' else v_verb || ' fixture' end, v_match, 'Fixture');
      end if;
    when 'disciplinary_records' then
      perform public.write_activity(case tg_op when 'DELETE' then 'Removed ' else 'Recorded ' end || lower(r ->> 'card_type')
        || ' card (' || (r ->> 'minute') || ''')', r ->> 'player_name', 'Discipline');
    when 'announcements' then
      perform public.write_activity(case when n ->> 'status' = 'Published' and coalesce(o ->> 'status', 'Draft') = 'Draft'
        then 'Published announcement' else v_verb || ' announcement' end, r ->> 'title', 'Announcement');
    when 'suspension_rules' then
      if tg_op = 'UPDATE' then
        perform public.write_activity('Updated suspension rules',
          (select name from public.competitions where id = (r ->> 'competition_id')::uuid), 'Discipline');
      end if;
    when 'system_settings' then perform public.write_activity('Updated system settings', 'Season ' || (r ->> 'current_season'), 'System');
  end case;
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','competition_managers','districts','stadiums','stadium_contacts','competitions','teams',
    'coaches','fixtures','disciplinary_records','announcements','suspension_rules','system_settings'] loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.audit_change()',
      t || '_audit', t);
  end loop;
end $$;

-- --------------------------------------------------------------- throttling ---
-- Counts one attempt and answers whether it is still within the limit.
create function public.hit_rate_limit(p_key text, p_max integer, p_window_seconds integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_hits integer;
begin
  delete from public.rate_limits where window_ends_at < now() - interval '1 day';
  insert into public.rate_limits as r (key, hits, window_ends_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update set
    hits = case when r.window_ends_at < now() then 1 else r.hits + 1 end,
    window_ends_at = case when r.window_ends_at < now() then excluded.window_ends_at else r.window_ends_at end
  returning hits into v_hits;
  return v_hits <= p_max;
end $$;
