-- HargeisaScore core schema.
-- Integrity rules live here so that no client, screen or script can bypass them.

create extension if not exists btree_gist with schema extensions;

create type public.staff_role as enum ('system_admin', 'league_manager');
create type public.account_status as enum ('Active', 'Suspended', 'Inactive');
create type public.stadium_status as enum ('Operational', 'Maintenance', 'Reserved');
create type public.playing_surface as enum ('Natural Turf', 'Hybrid Grass', 'FIFA Pro Turf');
create type public.competition_format as enum ('Round-Robin', 'Knockout', 'Group + Knockout');
create type public.competition_status as enum ('Active', 'Registration Open', 'Upcoming', 'Completed');
create type public.team_status as enum ('Pending', 'Approved', 'Rejected');
create type public.team_division as enum ('Division 1', 'Division 2', 'Division 3');
create type public.coach_role as enum ('Head Coach', 'Assistant Coach');
create type public.match_status as enum ('Scheduled', 'Upcoming', 'Live', 'Played', 'Postponed', 'Cancelled');
create type public.match_stage as enum ('Round-Robin', 'Group Stage', 'Knockout');
create type public.card_type as enum ('Yellow', 'Red');
create type public.announcement_status as enum ('Draft', 'Published');
create type public.announcement_category as enum (
  'Competition Opening', 'Registration Deadline', 'League Regulations',
  'Matchday', 'League Decision', 'Emergency', 'Fixture Change'
);
create type public.activity_category as enum (
  'Manager', 'Stadium', 'Competition', 'Team', 'Fixture',
  'Result', 'Discipline', 'Announcement', 'System'
);

-- One row only: the primary key can never hold a second value.
create table public.system_settings (
  id boolean primary key default true check (id),
  current_season text not null default '2027' check (length(btrim(current_season)) between 1 and 20),
  match_duration_minutes integer not null default 90 check (match_duration_minutes between 20 and 240),
  min_buffer_minutes integer not null default 30 check (min_buffer_minutes between 0 and 240),
  min_players_per_team integer not null default 15 check (min_players_per_team between 1 and 100),
  max_players_per_team integer not null default 28,
  public_portal_enabled boolean not null default true,
  auto_publish_fixture_changes boolean not null default true,
  updated_at timestamptz not null default now(),
  check (max_players_per_team between min_players_per_team and 100)
);
insert into public.system_settings default values;

-- Staff only. Coaches and players never have accounts.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.staff_role not null,
  full_name text not null check (length(btrim(full_name)) between 2 and 120),
  email text not null check (length(email) <= 254),
  phone text not null default '' check (length(phone) <= 30),
  status public.account_status not null default 'Active',
  last_password_reset timestamptz,
  created_at timestamptz not null default now()
);
create unique index profiles_email_key on public.profiles (lower(email));

create table public.districts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 120),
  code text not null check (code ~ '^[A-Z0-9]{2,6}$'),
  region text not null default '' check (length(region) <= 120),
  created_at timestamptz not null default now()
);
create unique index districts_name_key on public.districts (lower(name));
create unique index districts_code_key on public.districts (code);

create table public.stadiums (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 120),
  district_id uuid not null references public.districts (id) on delete restrict,
  location text not null default '' check (length(location) <= 200),
  capacity integer not null default 0 check (capacity between 0 and 200000),
  surface public.playing_surface not null default 'Natural Turf',
  floodlights boolean not null default false,
  status public.stadium_status not null default 'Operational',
  created_at timestamptz not null default now()
);
create unique index stadiums_name_key on public.stadiums (lower(name));
create index stadiums_district_idx on public.stadiums (district_id);

-- Venue administrators are contact records. They cannot sign in.
create table public.stadium_contacts (
  stadium_id uuid primary key references public.stadiums (id) on delete cascade,
  full_name text not null check (length(btrim(full_name)) between 2 and 120),
  email text not null default '' check (length(email) <= 254),
  phone text not null default '' check (length(phone) <= 30),
  status public.account_status not null default 'Active',
  updated_at timestamptz not null default now()
);

create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 120),
  season text not null check (length(btrim(season)) between 1 and 20),
  format public.competition_format not null,
  status public.competition_status not null default 'Upcoming',
  start_date date not null,
  end_date date not null,
  description text not null default '' check (length(description) <= 1000),
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create unique index competitions_name_season_key on public.competitions (lower(name), season);

create table public.competition_districts (
  competition_id uuid not null references public.competitions (id) on delete cascade,
  district_id uuid not null references public.districts (id) on delete restrict,
  primary key (competition_id, district_id)
);
create index competition_districts_district_idx on public.competition_districts (district_id);

create table public.competition_managers (
  competition_id uuid not null references public.competitions (id) on delete cascade,
  manager_id uuid not null references public.profiles (id) on delete cascade,
  primary key (competition_id, manager_id)
);
create index competition_managers_manager_idx on public.competition_managers (manager_id);

create table public.manager_districts (
  manager_id uuid not null references public.profiles (id) on delete cascade,
  district_id uuid not null references public.districts (id) on delete restrict,
  primary key (manager_id, district_id)
);
create index manager_districts_district_idx on public.manager_districts (district_id);

create table public.suspension_rules (
  competition_id uuid primary key references public.competitions (id) on delete cascade,
  yellow_card_threshold integer not null default 3 check (yellow_card_threshold between 2 and 10),
  yellow_ban_matches integer not null default 1 check (yellow_ban_matches between 1 and 5),
  red_ban_matches integer not null default 2 check (red_ban_matches between 1 and 10),
  notes text not null default '' check (length(notes) <= 1000),
  updated_at timestamptz not null default now()
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete restrict,
  district_id uuid not null references public.districts (id) on delete restrict,
  name text not null check (length(btrim(name)) between 2 and 120),
  short_code text not null check (short_code ~ '^[A-Z0-9]{2,3}$'),
  logo_primary text not null default '#0F5132' check (logo_primary ~ '^#[0-9A-Fa-f]{6}$'),
  logo_secondary text not null default '#FFFFFF' check (logo_secondary ~ '^#[0-9A-Fa-f]{6}$'),
  logo_path text check (length(logo_path) <= 200),
  division public.team_division not null default 'Division 1',
  group_name text check (group_name ~ '^Group [A-Z]$'),
  total_players integer not null check (total_players > 0),
  -- Optional free-text squad list. The official figure is always total_players.
  squad jsonb check (squad is null or jsonb_typeof(squad) = 'object'),
  registration_date date not null default current_date,
  status public.team_status not null default 'Pending',
  created_at timestamptz not null default now(),
  -- Lets fixtures reference (team, competition) so both teams must belong to the fixture's competition.
  unique (id, competition_id)
);
create unique index teams_name_key on public.teams (competition_id, lower(name));
create index teams_district_idx on public.teams (district_id);

create table public.coaches (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  role public.coach_role not null,
  full_name text not null check (length(btrim(full_name)) between 2 and 120),
  phone text check (length(phone) <= 30),
  email text check (length(email) <= 254),
  created_at timestamptz not null default now(),
  check (role = 'Assistant Coach' or length(btrim(coalesce(phone, ''))) > 0)
);
create unique index coaches_one_head_per_team on public.coaches (team_id) where role = 'Head Coach';
create index coaches_team_idx on public.coaches (team_id);

create table public.fixtures (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete restrict,
  round text not null check (length(btrim(round)) between 1 and 60),
  stage public.match_stage not null,
  home_team_id uuid not null,
  away_team_id uuid not null,
  stadium_id uuid not null references public.stadiums (id) on delete restrict,
  kickoff_at timestamptz not null,
  -- Kickoff plus match length plus buffer. Maintained by a trigger.
  slot tstzrange not null,
  status public.match_status not null default 'Scheduled',
  referee text check (length(referee) <= 120),
  home_score smallint check (home_score between 0 and 99),
  away_score smallint check (away_score between 0 and 99),
  -- Only for knockout matches that finish level.
  home_penalties smallint check (home_penalties between 0 and 99),
  away_penalties smallint check (away_penalties between 0 and 99),
  motm_name text check (length(motm_name) <= 120),
  motm_team_id uuid references public.teams (id) on delete restrict,
  motm_jersey text check (length(motm_jersey) <= 3),
  lineup jsonb check (lineup is null or jsonb_typeof(lineup) = 'object'),
  match_notes text check (length(match_notes) <= 1000),
  change_reason text check (length(change_reason) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (home_team_id, competition_id) references public.teams (id, competition_id) on delete restrict,
  foreign key (away_team_id, competition_id) references public.teams (id, competition_id) on delete restrict,
  constraint fixtures_distinct_teams check (home_team_id <> away_team_id),
  constraint fixtures_score_matches_status check (
    (status = 'Played') = (home_score is not null and away_score is not null)
    and (home_score is null) = (away_score is null)
  ),
  constraint fixtures_penalties_valid check (
    (home_penalties is null and away_penalties is null)
    or (stage = 'Knockout' and status = 'Played' and home_score = away_score
        and home_penalties is not null and away_penalties is not null
        and home_penalties <> away_penalties)
  ),
  constraint fixtures_knockout_has_winner check (
    not (stage = 'Knockout' and status = 'Played' and home_score = away_score and home_penalties is null)
  ),
  constraint fixtures_motm_valid check (
    (motm_name is null) = (motm_team_id is null)
    and (motm_team_id is null or motm_team_id in (home_team_id, away_team_id))
  ),
  -- A stadium can never host two overlapping matches, even under concurrent requests.
  constraint fixtures_stadium_free exclude using gist (stadium_id with =, slot with &&)
    where (status not in ('Postponed', 'Cancelled'))
);
create index fixtures_competition_kickoff_idx on public.fixtures (competition_id, kickoff_at);
create index fixtures_home_idx on public.fixtures (home_team_id, kickoff_at);
create index fixtures_away_idx on public.fixtures (away_team_id, kickoff_at);
create index fixtures_motm_team_idx on public.fixtures (motm_team_id) where motm_team_id is not null;

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete restrict,
  player_name text not null check (length(btrim(player_name)) between 2 and 120),
  minute smallint not null check (minute between 1 and 120)
);
create index goals_fixture_idx on public.goals (fixture_id);
create index goals_team_idx on public.goals (team_id);

create table public.disciplinary_records (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete restrict,
  fixture_id uuid not null references public.fixtures (id) on delete restrict,
  team_id uuid not null references public.teams (id) on delete restrict,
  player_name text not null check (length(btrim(player_name)) between 2 and 120),
  jersey_number text check (length(jersey_number) <= 3),
  card_type public.card_type not null,
  minute smallint not null check (minute between 1 and 120),
  reason text check (length(reason) <= 300),
  incident_date date not null,
  created_at timestamptz not null default now()
);
create index disciplinary_competition_idx on public.disciplinary_records (competition_id);
create index disciplinary_fixture_idx on public.disciplinary_records (fixture_id);
create index disciplinary_team_idx on public.disciplinary_records (team_id);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  fixture_id uuid references public.fixtures (id) on delete set null,
  title text not null check (length(btrim(title)) between 3 and 200),
  category public.announcement_category not null,
  content text not null check (length(btrim(content)) between 3 and 5000),
  status public.announcement_status not null default 'Draft',
  author_name text not null default '',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'Published') = (published_at is not null))
);
create index announcements_competition_idx on public.announcements (competition_id, published_at desc);
create index announcements_fixture_idx on public.announcements (fixture_id) where fixture_id is not null;

create table public.activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_name text not null,
  actor_role text not null,
  action text not null,
  affected_record text not null,
  category public.activity_category not null,
  created_at timestamptz not null default now()
);
create index activity_logs_created_idx on public.activity_logs (created_at desc);
create index activity_logs_actor_idx on public.activity_logs (actor_id);

-- Counters for login and password-reset throttling. Reachable by the server key only.
create table public.rate_limits (
  key text primary key,
  hits integer not null,
  window_ends_at timestamptz not null
);
