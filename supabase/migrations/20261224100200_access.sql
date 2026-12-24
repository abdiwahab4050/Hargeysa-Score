-- Access control. Everything is closed first, then opened table by table and column by column.
-- anon          = public visitors
-- authenticated = signed-in staff, further limited by the policies below

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;
alter default privileges for role postgres revoke execute on functions from public;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

grant execute on function public.is_system_admin(), public.is_staff(), public.manages_competition(uuid),
  public.manages_team(uuid), public.public_portal_open() to anon, authenticated;
grant execute on function public.save_team(uuid, jsonb), public.create_fixtures(uuid, jsonb, jsonb),
  public.stadium_bookings(timestamptz, timestamptz),
  public.check_fixture_conflicts(uuid, uuid, uuid, timestamptz, uuid),
  public.update_fixture_schedule(uuid, timestamptz, uuid, public.match_status, text, text, jsonb, boolean),
  public.confirm_match_result(uuid, jsonb), public.save_competition(uuid, jsonb),
  public.save_stadium(uuid, jsonb, jsonb), public.save_manager(uuid, jsonb, boolean) to authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
grant all on all tables in schema public to service_role;

-- Public visitors: published football information only, never contact details.
grant select on public.system_settings, public.districts, public.competitions, public.competition_districts,
  public.fixtures, public.goals, public.disciplinary_records to anon;
grant select (id, name, district_id) on public.stadiums to anon;
grant select (id, competition_id, district_id, name, short_code, logo_primary, logo_secondary, logo_path, division,
  group_name, total_players, squad, registration_date, status) on public.teams to anon;
grant select (id, team_id, role, full_name) on public.coaches to anon;
grant select (id, competition_id, fixture_id, title, category, content, status, author_name, published_at)
  on public.announcements to anon;

-- Staff.
grant select on all tables in schema public to authenticated;
revoke select on public.rate_limits from authenticated;
grant insert, update, delete on public.districts, public.stadiums, public.stadium_contacts, public.competitions,
  public.competition_districts, public.competition_managers, public.manager_districts to authenticated;
grant insert on public.profiles to authenticated;
grant update (full_name, email, phone, status, last_password_reset) on public.profiles to authenticated;
grant update on public.system_settings, public.suspension_rules to authenticated;
grant insert, update on public.teams, public.announcements to authenticated;
grant insert, update, delete on public.coaches to authenticated;
grant insert, delete on public.disciplinary_records to authenticated;
-- Scores are absent on purpose: confirm_match_result is the only way to write them.
grant insert (competition_id, round, stage, home_team_id, away_team_id, stadium_id, kickoff_at, slot, status, referee, lineup)
  on public.fixtures to authenticated;
grant update (stadium_id, kickoff_at, status, referee, lineup, change_reason) on public.fixtures to authenticated;

-- ------------------------------------------------------------------ policies ---
-- A suspended staff member keeps a valid token until it expires, so staff policies always
-- check the live account status through is_staff(), is_system_admin() or manages_competition().

create policy "settings: public read" on public.system_settings for select to anon using (true);
create policy "settings: staff read" on public.system_settings for select to authenticated using ((select public.is_staff()));
create policy "settings: admin update" on public.system_settings for update to authenticated
  using ((select public.is_system_admin())) with check ((select public.is_system_admin()));

create policy "profiles: self or admin read" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_system_admin()));
create policy "profiles: admin registers managers" on public.profiles for insert to authenticated
  with check ((select public.is_system_admin()) and role = 'league_manager');
create policy "profiles: admin updates managers" on public.profiles for update to authenticated
  using ((select public.is_system_admin()) and role = 'league_manager') with check (role = 'league_manager');

create policy "districts: public read" on public.districts for select to anon using ((select public.public_portal_open()));
create policy "districts: staff read" on public.districts for select to authenticated using ((select public.is_staff()));
create policy "districts: admin insert" on public.districts for insert to authenticated with check ((select public.is_system_admin()));
create policy "districts: admin update" on public.districts for update to authenticated using ((select public.is_system_admin()));
create policy "districts: admin delete" on public.districts for delete to authenticated using ((select public.is_system_admin()));

create policy "stadiums: public read" on public.stadiums for select to anon using ((select public.public_portal_open()));
create policy "stadiums: staff read" on public.stadiums for select to authenticated using ((select public.is_staff()));
create policy "stadiums: admin insert" on public.stadiums for insert to authenticated with check ((select public.is_system_admin()));
create policy "stadiums: admin update" on public.stadiums for update to authenticated using ((select public.is_system_admin()));
create policy "stadiums: admin delete" on public.stadiums for delete to authenticated using ((select public.is_system_admin()));

create policy "stadium contacts: admin" on public.stadium_contacts for all to authenticated
  using ((select public.is_system_admin())) with check ((select public.is_system_admin()));

create policy "competitions: public read" on public.competitions for select to anon using ((select public.public_portal_open()));
create policy "competitions: assigned read" on public.competitions for select to authenticated
  using ((select public.is_system_admin()) or public.manages_competition(id));
create policy "competitions: admin insert" on public.competitions for insert to authenticated with check ((select public.is_system_admin()));
create policy "competitions: admin update" on public.competitions for update to authenticated using ((select public.is_system_admin()));
create policy "competitions: admin delete" on public.competitions for delete to authenticated using ((select public.is_system_admin()));

create policy "competition districts: public read" on public.competition_districts for select to anon using ((select public.public_portal_open()));
create policy "competition districts: assigned read" on public.competition_districts for select to authenticated
  using ((select public.is_system_admin()) or public.manages_competition(competition_id));
create policy "competition districts: admin insert" on public.competition_districts for insert to authenticated with check ((select public.is_system_admin()));
create policy "competition districts: admin delete" on public.competition_districts for delete to authenticated using ((select public.is_system_admin()));

create policy "competition managers: own or admin read" on public.competition_managers for select to authenticated
  using (manager_id = (select auth.uid()) or (select public.is_system_admin()));
create policy "competition managers: admin insert" on public.competition_managers for insert to authenticated with check ((select public.is_system_admin()));
create policy "competition managers: admin delete" on public.competition_managers for delete to authenticated using ((select public.is_system_admin()));

create policy "manager districts: own or admin read" on public.manager_districts for select to authenticated
  using (manager_id = (select auth.uid()) or (select public.is_system_admin()));
create policy "manager districts: admin insert" on public.manager_districts for insert to authenticated with check ((select public.is_system_admin()));
create policy "manager districts: admin delete" on public.manager_districts for delete to authenticated using ((select public.is_system_admin()));

create policy "suspension rules: assigned read" on public.suspension_rules for select to authenticated
  using ((select public.is_system_admin()) or public.manages_competition(competition_id));
create policy "suspension rules: manager update" on public.suspension_rules for update to authenticated
  using (public.manages_competition(competition_id)) with check (public.manages_competition(competition_id));

create policy "teams: public read approved" on public.teams for select to anon
  using (status = 'Approved' and (select public.public_portal_open()));
create policy "teams: assigned read" on public.teams for select to authenticated
  using ((select public.is_system_admin()) or public.manages_competition(competition_id));
create policy "teams: manager insert" on public.teams for insert to authenticated with check (public.manages_competition(competition_id));
create policy "teams: manager update" on public.teams for update to authenticated
  using (public.manages_competition(competition_id)) with check (public.manages_competition(competition_id));

create policy "coaches: public read" on public.coaches for select to anon
  using (exists (select 1 from public.teams t where t.id = team_id));
create policy "coaches: assigned read" on public.coaches for select to authenticated
  using ((select public.is_system_admin()) or public.manages_team(team_id));
create policy "coaches: manager insert" on public.coaches for insert to authenticated with check (public.manages_team(team_id));
create policy "coaches: manager update" on public.coaches for update to authenticated
  using (public.manages_team(team_id)) with check (public.manages_team(team_id));
create policy "coaches: manager delete" on public.coaches for delete to authenticated using (public.manages_team(team_id));

create policy "fixtures: public read" on public.fixtures for select to anon using ((select public.public_portal_open()));
create policy "fixtures: assigned read" on public.fixtures for select to authenticated
  using ((select public.is_system_admin()) or public.manages_competition(competition_id));
create policy "fixtures: manager insert" on public.fixtures for insert to authenticated with check (public.manages_competition(competition_id));
create policy "fixtures: manager update" on public.fixtures for update to authenticated
  using (public.manages_competition(competition_id)) with check (public.manages_competition(competition_id));

create policy "goals: public read" on public.goals for select to anon using ((select public.public_portal_open()));
create policy "goals: assigned read" on public.goals for select to authenticated
  using (exists (select 1 from public.fixtures f where f.id = fixture_id));

create policy "cards: public read" on public.disciplinary_records for select to anon using ((select public.public_portal_open()));
create policy "cards: assigned read" on public.disciplinary_records for select to authenticated
  using ((select public.is_system_admin()) or public.manages_competition(competition_id));
create policy "cards: manager insert" on public.disciplinary_records for insert to authenticated with check (public.manages_competition(competition_id));
create policy "cards: manager delete" on public.disciplinary_records for delete to authenticated using (public.manages_competition(competition_id));

create policy "announcements: public read published" on public.announcements for select to anon
  using (status = 'Published' and (select public.public_portal_open()));
create policy "announcements: assigned read" on public.announcements for select to authenticated
  using ((select public.is_system_admin()) or public.manages_competition(competition_id));
create policy "announcements: manager insert" on public.announcements for insert to authenticated with check (public.manages_competition(competition_id));
create policy "announcements: manager update" on public.announcements for update to authenticated
  using (public.manages_competition(competition_id)) with check (public.manages_competition(competition_id));

create policy "activity: admin read" on public.activity_logs for select to authenticated using ((select public.is_system_admin()));
-- rate_limits has no policy: only the server key reaches it.

-- Team logos. Anyone can view them; only the server, after its own permission check, writes them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-logos', 'team-logos', true, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;
