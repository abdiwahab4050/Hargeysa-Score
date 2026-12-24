// Fills an EMPTY database with sample records, for development and demonstrations.
// Records are saved through the same rules and permissions as the website uses.
import { readFileSync } from 'node:fs';
import { createStaff, publicClient, rememberedPassword, run, serviceClient } from './lib.mjs';

const data = JSON.parse(readFileSync(new URL('./demo-data.json', import.meta.url), 'utf8'));
const HOUR = 3_600_000;
const day = (offset) => new Date(Date.now() + 3 * HOUR + offset * 24 * HOUR).toISOString().slice(0, 10);
const kickoff = (f) => `${day(f.day)}T${f.kickoffTime}:00+03:00`;

const service = serviceClient();
const existing = await run(service.from('competitions').select('id').limit(1));
if (existing.length) {
  console.error('This database already has competitions. The sample data is only for an empty database.');
  process.exit(1);
}

async function signIn(role, email, fullName, phone) {
  const password = rememberedPassword(role, email);
  const id = await createStaff(service, {
    role: role === 'System Admin' ? 'system_admin' : 'league_manager', email, fullName, phone, password,
  });
  const db = publicClient();
  await run(db.auth.signInWithPassword({ email, password }));
  return { id, db };
}

const ids = {};
const idsOf = (keys) => keys.map((key) => ids[key]);

const admin = await signIn('System Admin', 'admin@hargeisascore.org', 'System Admin', '');
for (const { id, ...district } of data.districts) {
  ids[id] = (await run(admin.db.from('districts').insert(district).select('id').single())).id;
}
for (const { id, contact, ...stadium } of data.stadiums) {
  ids[id] = await run(admin.db.rpc('save_stadium', {
    p_id: null, p_stadium: { ...stadium, districtId: ids[stadium.districtId] }, p_contact: contact,
  }));
}
for (const { id, startDay, endDay, ...competition } of data.competitions) {
  ids[id] = await run(admin.db.rpc('save_competition', {
    p_id: null,
    p_data: { ...competition, startDate: day(startDay), endDate: day(endDay), districtIds: idsOf(competition.districtIds), managerIds: [] },
  }));
}

const managerOf = {};
for (const m of data.managers) {
  const manager = await signIn('League Manager', m.email, m.fullName, m.phone);
  await run(admin.db.rpc('save_manager', {
    p_id: manager.id, p_is_new: false,
    p_data: { ...m, status: 'Active', districtIds: idsOf(m.districtIds), competitionIds: idsOf(m.competitionIds) },
  }));
  for (const competition of m.competitionIds) managerOf[competition] = manager.db;
}

for (const { id, ...team } of data.teams) {
  ids[id] = await run(managerOf[team.competitionId].rpc('save_team', {
    p_team_id: null,
    p_team: { ...team, competitionId: ids[team.competitionId], districtId: ids[team.districtId], registrationDate: day(team.registrationDay) },
  }));
}

const started = new Set();
for (const f of data.fixtures) {
  const db = managerOf[f.competitionId];
  await run(db.rpc('create_fixtures', {
    p_competition_id: ids[f.competitionId],
    p_fixtures: [{
      ...f, status: f.status === 'Played' ? 'Upcoming' : f.status, kickoffAt: kickoff(f),
      homeTeamId: ids[f.homeTeamId], awayTeamId: ids[f.awayTeamId], stadiumId: ids[f.stadiumId],
    }],
  }));
  const saved = await run(db.from('fixtures').select('id')
    .eq('home_team_id', ids[f.homeTeamId]).eq('away_team_id', ids[f.awayTeamId]).single());
  ids[f.id] = saved.id;
  if (Date.parse(kickoff(f)) > Date.now()) continue;
  started.add(f.id);
  if (f.status !== 'Played') continue;
  await run(db.rpc('confirm_match_result', {
    p_fixture_id: saved.id,
    p_result: {
      homeScore: f.homeScore, awayScore: f.awayScore, referee: f.referee ?? '', matchNotes: f.matchNotes ?? '',
      goalScorers: f.goalScorers.map((g) => ({ ...g, teamId: ids[g.teamId] })),
      motmName: f.motm?.playerName ?? '', motmTeamId: ids[f.motm?.teamId] ?? null, motmJersey: f.motm?.jerseyNumber ?? '',
    },
  }));
}

for (const c of data.cards.filter((card) => started.has(card.matchId))) {
  await run(managerOf[c.competitionId].from('disciplinary_records').insert({
    competition_id: ids[c.competitionId], fixture_id: ids[c.matchId], team_id: ids[c.teamId], player_name: c.playerName,
    jersey_number: c.jerseyNumber, card_type: c.cardType, minute: c.minute, reason: c.reason,
    incident_date: day(data.fixtures.find((f) => f.id === c.matchId).day),
  }));
}
for (const [competition, db] of Object.entries(managerOf)) {
  const r = data.suspensionRules;
  await run(db.from('suspension_rules').update({
    yellow_card_threshold: r.yellowCardThreshold, yellow_ban_matches: r.yellowAccumulationBanMatches,
    red_ban_matches: r.directRedBanMatches, notes: r.notes,
  }).eq('competition_id', ids[competition]));
}
for (const a of data.announcements) {
  await run(managerOf[a.competitionId].from('announcements').insert({
    competition_id: ids[a.competitionId], title: a.title, category: a.category, content: a.content, status: a.status,
    published_at: `${day(a.day)}T10:00:00+03:00`,
  }));
}

console.log(`Sample data saved: ${data.competitions.length} competitions, ${data.teams.length} teams, ${data.fixtures.length} fixtures.`);
console.log('The sign-in details are in .credentials/accounts.txt.');
