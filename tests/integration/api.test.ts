import { beforeAll, describe, expect, it } from 'vitest';
import { account, at, browser, league, must, PASSWORD, service, teamInput, unique, visitor, type Account } from './support';

let admin: Account, manager: Account, outsider: Account;
let cup: Awaited<ReturnType<typeof league>>;
const teams: string[] = [];

const fixture = (home: number, away: number, stadium: number, days: number, time = '20:30', extra = {}) => ({
  competitionId: cup.competitionId, round: 'Matchday 1', stage: 'Round-Robin', homeTeamId: teams[home], awayTeamId: teams[away],
  stadiumId: cup.stadiums[stadium], ...at(days, time), status: 'Scheduled', referee: '', lineup: null, ...extra,
});
const find = async (home: number, away: number) =>
  (await must(manager.db.from('fixtures').select('*').eq('home_team_id', teams[home]).eq('away_team_id', teams[away]).single()));
const result = (homeScore: number, awayScore: number, extra = {}) => ({
  homeScore, awayScore, goalScorers: [], motmName: '', motmTeamId: null, motmJersey: '', referee: '', matchNotes: '', ...extra,
});

beforeAll(async () => {
  [admin, manager, outsider] = await Promise.all([account('system_admin'), account('league_manager'), account('league_manager')]);
  cup = await league(admin, [manager]);
  for (const name of ['Alpha', 'Bravo', 'Charlie', 'Delta']) {
    const saved = await manager.api('POST', '/api/teams', teamInput(cup, name));
    expect(saved.body).toHaveProperty('id');
    teams.push(saved.body.id);
  }
});

describe('sign-in', () => {
  it('answers the same for an unknown email and a wrong password', async () => {
    const wrong = await browser()('POST', '/api/auth/login', { email: manager.email, password: 'nope' });
    const unknown = await browser()('POST', '/api/auth/login', { email: `x${unique()}@test.local`, password: 'nope' });
    expect([wrong.status, wrong.body]).toEqual([401, unknown.body]);
    expect(unknown.status).toBe(401);
  });
  it('blocks repeated attempts', async () => {
    const api = browser();
    const statuses = [];
    for (let i = 0; i < 9; i++) statuses.push((await api('POST', '/api/auth/login', { email: 'guess@test.local', password: 'nope' })).status);
    expect(statuses).toEqual([...Array(8).fill(401), 429]);
  });
  it('keeps session cookies away from scripts, and drops them with the browser when asked', async () => {
    const api = browser();
    const kept = await api('POST', '/api/auth/login', { email: manager.email, password: PASSWORD, keepLoggedIn: true });
    const session = await browser()('POST', '/api/auth/login', { email: manager.email, password: PASSWORD, keepLoggedIn: false });
    const auth = (r: typeof kept) => r.headers.getSetCookie().filter((c) => c.startsWith('sb-') && !/max-age=0/i.test(c));
    expect(auth(kept).length).toBeGreaterThan(0);
    for (const c of [...auth(kept), ...auth(session)]) expect(c).toMatch(/httponly/i);
    for (const c of auth(kept)) expect(c).toMatch(/max-age/i);
    for (const c of auth(session)) expect(c).not.toMatch(/max-age|expires/i);
  });
  it('ends the session on sign-out', async () => {
    const api = browser();
    await api('POST', '/api/auth/login', { email: manager.email, password: PASSWORD });
    expect((await api('GET', '/api/staff/snapshot')).status).toBe(200);
    await api('POST', '/api/auth/logout');
    expect((await api('GET', '/api/staff/snapshot')).status).toBe(401);
  });
  it('gives the same reset answer for unknown accounts, and resets once with a valid link', async () => {
    const person = await account('league_manager', false);
    expect((await browser()('POST', '/api/auth/forgot-password', { email: 'nobody@test.local' })).body).toEqual({ ok: true });
    expect((await browser()('POST', '/api/auth/forgot-password', { email: person.email })).body).toEqual({ ok: true });
    const mail = async () => (await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=to:${person.email}`)).json()).messages[0];
    let message = await mail();
    for (let i = 0; !message && i < 20; i++) { await new Promise((r) => setTimeout(r, 250)); message = await mail(); }
    const full = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${message.ID}`)).json();
    const tokenHash = /reset-password\?token_hash=([\w-]+)/.exec(full.HTML)![1];
    const body = { tokenHash, password: 'Brand-new-2028' };
    expect((await browser()('POST', '/api/auth/reset-password', body)).status).toBe(200);
    expect((await browser()('POST', '/api/auth/reset-password', body)).status).toBe(400);
    expect((await browser()('POST', '/api/auth/login', { email: person.email, password: PASSWORD })).status).toBe(401);
    expect((await browser()('POST', '/api/auth/login', { email: person.email, password: 'Brand-new-2028' })).status).toBe(200);
  });
});

describe('access control', () => {
  it('requires a session, the right role and the same origin', async () => {
    expect((await browser()('POST', '/api/teams', teamInput(cup, 'X'))).status).toBe(401);
    expect((await admin.api('POST', '/api/teams', teamInput(cup, 'X'))).status).toBe(403);
    expect((await manager.api('POST', '/api/admin/districts', { name: 'X1', code: 'XX' })).status).toBe(403);
    expect((await manager.api('POST', '/api/teams', teamInput(cup, 'X'), { origin: 'https://evil.example' })).status).toBe(403);
    expect((await manager.api('POST', '/api/teams', teamInput(cup, 'X'), { origin: '' })).status).toBe(403);
  });
  it('sends visitors without a session from the dashboards to the login page', async () => {
    const response = await browser()('GET', '/admin');
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toMatch(/\/login$/);
  });
  it('keeps a manager out of competitions assigned to someone else', async () => {
    expect((await outsider.api('POST', '/api/teams', teamInput(cup, 'Intruder'))).status).toBe(403);
    expect((await outsider.api('PATCH', `/api/teams/${teams[0]}/status`, { status: 'Rejected' })).status).toBe(404);
    const snapshot = (await outsider.api('GET', '/api/staff/snapshot')).body;
    expect(snapshot.competitions).toEqual([]);
    expect(snapshot.teams).toEqual([]);
    expect(snapshot.managers.map((m: { id: string }) => m.id)).toEqual([outsider.id]);
    expect(snapshot.stadiumContacts).toEqual([]);
    expect(snapshot.activityLogs).toEqual([]);
  });
  it('holds even when the website is bypassed', async () => {
    const db = manager.db;
    expect((await db.from('profiles').update({ role: 'system_admin' }).eq('id', manager.id).select()).error).toBeTruthy();
    expect((await db.from('fixtures').update({ home_score: 9 }).neq('id', crypto.randomUUID()).select()).error).toBeTruthy();
    expect((await db.from('activity_logs').insert({ actor_name: 'x', actor_role: 'x', action: 'x', affected_record: 'x', category: 'System' })).error).toBeTruthy();
    expect((await db.from('rate_limits').select()).error).toBeTruthy();
    expect((await db.rpc('hit_rate_limit', { p_key: 'x', p_max: 1, p_window_seconds: 1 })).error).toBeTruthy();
    expect((await db.from('competitions').update({ name: 'Mine now' }).eq('id', cup.competitionId).select()).data).toEqual([]);
    expect((await outsider.db.from('coaches').select()).data).toEqual([]);
  });
  it('never shows contact details or unpublished records to visitors', async () => {
    const db = visitor();
    for (const [table, columns] of [['profiles', '*'], ['stadium_contacts', '*'], ['activity_logs', '*'], ['coaches', 'phone'], ['suspension_rules', '*'], ['competition_managers', '*']]) {
      expect((await db.from(table).select(columns)).error, table).toBeTruthy();
    }
    await manager.api('POST', '/api/teams', teamInput(cup, 'Hidden', { status: 'Pending' }));
    expect((await db.from('teams').select('name').eq('name', `Hidden ${cup.tag}`)).data).toEqual([]);
    expect((await db.from('teams').insert({ name: 'x' })).error).toBeTruthy();
    expect((await db.auth.signUp({ email: `${unique()}@test.local`, password: PASSWORD })).error).toBeTruthy();
  });
});

describe('teams and coaches', () => {
  it('explains invalid input', async () => {
    const response = await manager.api('POST', '/api/teams', teamInput(cup, '', { name: '', totalPlayers: 3 }));
    expect(response.status).toBe(422);
    expect(response.body.fields.name).toMatch(/^Team name must/);
    expect((await manager.api('POST', '/api/teams', teamInput(cup, 'Few', { totalPlayers: 3 }))).body.error).toMatch(/between 15 and 28/);
    expect((await manager.api('POST', '/api/teams', teamInput(cup, 'Alpha'))).status).toBe(409);
  });
  it('stores hostile text as plain text', async () => {
    const name = `'; drop table teams; -- <script>`;
    const saved = await manager.api('POST', '/api/teams', teamInput(cup, name));
    expect((await must(manager.db.from('teams').select('name').eq('id', saved.body.id).single())).name).toBe(`${name} ${cup.tag}`);
  });
  it('edits the team and its coaches together', async () => {
    await manager.api('PUT', `/api/teams/${teams[3]}`, teamInput(cup, 'Delta', { headCoachName: 'New Coach', assistantCoachName: 'Helper One' }));
    const coaches = await must(manager.db.from('coaches').select('role, full_name').eq('team_id', teams[3]).order('role'));
    expect(coaches.map((c) => c.full_name).sort()).toEqual(['Helper One', 'New Coach']);
    expect((await manager.api('POST', '/api/coaches', { teamId: teams[3], role: 'Head Coach', fullName: 'Second Head', phone: '063123456' })).status).toBe(409);
  });
  it('accepts a real image as a logo and refuses anything else', async () => {
    const upload = (bytes: Uint8Array<ArrayBuffer>) => { const f = new FormData(); f.set('logo', new File([bytes], 'logo.png', { type: 'image/png' })); return f; };
    const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
    expect((await manager.api('PUT', `/api/teams/${teams[0]}/logo`, upload(png))).status).toBe(200);
    const team = (await manager.api('GET', '/api/staff/snapshot')).body.teams.find((t: { id: string }) => t.id === teams[0]);
    expect((await fetch(team.logoUrl)).status).toBe(200);
    expect((await manager.api('PUT', `/api/teams/${teams[0]}/logo`, upload(new TextEncoder().encode('<svg onload=alert(1)>')))).status).toBe(422);
    expect((await manager.api('PUT', `/api/teams/${teams[0]}/logo`, upload(new Uint8Array(1_100_000)))).status).toBe(413);
    expect((await outsider.api('PUT', `/api/teams/${teams[0]}/logo`, upload(png))).status).toBe(404);
    expect((await manager.api('DELETE', `/api/teams/${teams[0]}/logo`)).status).toBe(200);
  });
});

describe('fixtures and results', () => {
  it('refuses double bookings of a team or a stadium', async () => {
    expect((await manager.api('POST', '/api/fixtures', fixture(0, 1, 0, 5))).status).toBe(200);
    expect((await manager.api('POST', '/api/fixtures', fixture(2, 3, 0, 5, '21:30'))).status).toBe(409);
    expect((await manager.api('POST', '/api/fixtures', fixture(0, 2, 1, 5, '20:00'))).status).toBe(409);
    expect((await manager.api('POST', '/api/fixtures', fixture(2, 3, 0, 5, '22:30'))).status).toBe(200);
    const check = (await manager.api('POST', '/api/fixtures/conflicts', { homeTeamId: teams[0], awayTeamId: teams[2], stadiumId: cup.stadiums[0], ...at(5) })).body;
    expect(check.hasConflict).toBe(true);
    expect(check.suggestedSlots).not.toContain('20:30');
    expect(check.availableStadiumIds).toContain(cup.stadiums[1]);
  });
  it('lets only one of two simultaneous bookings through', async () => {
    const both = await Promise.all([
      manager.api('POST', '/api/fixtures', fixture(0, 1, 1, 9)), manager.api('POST', '/api/fixtures', fixture(1, 0, 1, 9, '21:00')),
    ]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
  });
  it('reschedules and publishes a notice only for a real change', async () => {
    const f = await find(2, 3);
    const notices = async () => (await must(manager.db.from('announcements').select('content').eq('fixture_id', f.id))).map((n) => n.content);
    const update = { stadiumId: cup.stadiums[1], ...at(6), status: 'Scheduled', referee: '', changeReason: 'Lighting repair', lineup: null, publishAnnouncement: true };
    expect((await manager.api('PUT', `/api/fixtures/${f.id}`, update)).status).toBe(200);
    expect((await manager.api('PUT', `/api/fixtures/${f.id}`, { ...update, referee: 'Someone' })).status).toBe(200);
    const texts = await notices();
    expect(texts).toHaveLength(1);
    expect(texts[0]).toMatch(/20:30.*Lighting repair/);
  });
  it('records a result only after kickoff, and never more scorers than goals', async () => {
    const future = await find(2, 3);
    expect((await manager.api('PUT', `/api/fixtures/${future.id}/result`, result(1, 0))).status).toBe(422);
    await manager.api('POST', '/api/fixtures', fixture(0, 2, 0, -3));
    const f = await find(0, 2);
    const goal = { teamId: teams[0], playerName: 'Ali Test', minute: 10 };
    expect((await manager.api('PUT', `/api/fixtures/${f.id}/result`, result(1, 0, { goalScorers: [goal, goal] }))).status).toBe(422);
    expect((await manager.api('PUT', `/api/fixtures/${f.id}/result`, result(-1, 0))).status).toBe(422);
    expect((await outsider.api('PUT', `/api/fixtures/${f.id}/result`, result(1, 0))).status).toBe(403);
    expect((await manager.api('PUT', `/api/fixtures/${f.id}/result`, result(2, 0, { goalScorers: [goal, goal] }))).status).toBe(200);
    expect((await manager.api('PUT', `/api/fixtures/${f.id}/result`, result(1, 0, { goalScorers: [goal] }))).status).toBe(200);
    const saved = await must(visitor().from('fixtures').select('status, home_score, goals(player_name)').eq('id', f.id).single());
    expect(saved).toEqual({ status: 'Played', home_score: 1, goals: [{ player_name: 'Ali Test' }] });
    const move = { stadiumId: cup.stadiums[1], ...at(8), status: 'Scheduled', referee: '', changeReason: '', lineup: null, publishAnnouncement: false };
    expect((await manager.api('PUT', `/api/fixtures/${f.id}`, move)).status).toBe(422);
    const card = { competitionId: cup.competitionId, matchId: f.id, teamId: teams[1], playerName: 'Wrong Team', jerseyNumber: '', cardType: 'Red', minute: 5, reason: '', date: at(-3).date };
    expect((await manager.api('POST', '/api/cards', card)).status).toBe(422);
    expect((await manager.api('POST', '/api/cards', { ...card, teamId: teams[2] })).status).toBe(200);
  });
  it('protects a scheduled team from losing its approval', async () => {
    expect((await manager.api('PATCH', `/api/teams/${teams[0]}/status`, { status: 'Rejected' })).status).toBe(422);
  });
  it('needs a winner in a knockout match', async () => {
    await manager.api('POST', '/api/fixtures', fixture(1, 3, 1, -5, '18:00', { stage: 'Knockout', round: 'Final' }));
    const f = await find(1, 3);
    expect((await manager.api('PUT', `/api/fixtures/${f.id}/result`, result(1, 1))).status).toBe(422);
    expect((await manager.api('PUT', `/api/fixtures/${f.id}/result`, result(1, 1, { homePenalties: 4, awayPenalties: 3 }))).status).toBe(200);
  });
});

describe('fixture generator', () => {
  it.each([['Round-Robin', 6], ['Knockout', 2], ['Group + Knockout', 2]])('draws a %s competition for four teams without conflicts', async (format, expected) => {
    const l = await league(admin, [manager], format as string);
    for (const n of ['A1', 'B2', 'C3', 'D4']) await manager.api('POST', '/api/teams', teamInput(l, n));
    const input = { competitionId: l.competitionId, division: 'all', startDate: at(2).date, kickoffTimes: ['18:00', '20:30'], stadiumIds: l.stadiums, groupCount: 2 };
    const response = await manager.api('POST', '/api/fixtures/generate', input);
    expect(response.body).toEqual({ created: expected });
    const saved = await must(manager.db.from('fixtures').select('home_team_id, away_team_id').eq('competition_id', l.competitionId));
    expect(new Set(saved.map((f) => [f.home_team_id, f.away_team_id].sort().join())).size).toBe(expected);
    expect((await manager.api('POST', '/api/fixtures/generate', input)).status).toBe(422);
    expect((await outsider.api('POST', '/api/fixtures/generate', input)).status).toBe(403);
  });
});

describe('system administration', () => {
  it('runs the whole life of a manager account', async () => {
    const email = `new-${unique()}@test.local`;
    const input = { fullName: 'New Manager', email, phone: '063 1234567', status: 'Active', districtIds: [cup.districtId], competitionIds: [cup.competitionId], password: 'First-pass-1' };
    expect((await admin.api('POST', '/api/admin/managers', { ...input, password: 'short' })).status).toBe(422);
    expect((await admin.api('POST', '/api/admin/managers', input)).status).toBe(200);
    expect((await admin.api('POST', '/api/admin/managers', input)).status).toBe(409);
    const { id } = await must(admin.db.from('profiles').select('id').eq('email', email).single());
    const person = browser();
    expect((await person('POST', '/api/auth/login', { email, password: 'First-pass-1', keepLoggedIn: true })).body.redirectTo).toBe('/manager');
    expect((await person('GET', '/api/staff/snapshot')).body.competitions).toHaveLength(1);
    expect((await admin.api('PATCH', `/api/admin/managers/${id}/status`, { status: 'Suspended' })).status).toBe(200);
    // The open session stops working at once, not only the next sign-in.
    expect((await person('GET', '/api/staff/snapshot')).status).toBe(401);
    expect((await browser()('POST', '/api/auth/login', { email, password: 'First-pass-1' })).status).toBe(403);
    expect((await admin.api('POST', `/api/admin/managers/${id}/password-reset`)).status).toBe(422);
    const renamed = `renamed-${unique()}@test.local`;
    expect((await admin.api('PUT', `/api/admin/managers/${id}`, { ...input, email: renamed, password: 'Second-pass-2', competitionIds: [] })).status).toBe(200);
    expect((await browser()('POST', '/api/auth/login', { email: renamed, password: 'Second-pass-2' })).status).toBe(200);
    expect((await admin.api('POST', `/api/admin/managers/${id}/password-reset`)).status).toBe(200);
    expect((await admin.api('PATCH', `/api/admin/managers/${admin.id}/status`, { status: 'Suspended' })).status).toBe(404);
  });
  it('saves stadiums, districts and settings, and writes the audit trail', async () => {
    const tag = unique();
    expect((await admin.api('POST', '/api/admin/districts', { name: `D ${tag}`, code: tag.slice(0, 6), region: '' })).status).toBe(200);
    const stadium = { name: `S ${tag}`, districtId: cup.districtId, location: '', capacity: 100, surface: 'Natural Turf', floodlights: true, status: 'Operational' };
    const saved = await admin.api('POST', '/api/admin/stadiums', { stadium, contact: { fullName: 'Venue Person', email: '', phone: '', status: 'Active' } });
    expect((await admin.api('PUT', `/api/admin/stadiums/${saved.body.id}`, { stadium: { ...stadium, status: 'Maintenance' }, contact: null })).status).toBe(200);
    expect((await manager.api('POST', '/api/fixtures', fixture(0, 1, 0, 20, '20:30', { stadiumId: saved.body.id }))).status).toBe(409);
    const { settings } = (await admin.api('GET', '/api/staff/snapshot')).body;
    expect((await admin.api('PUT', '/api/admin/settings', settings)).status).toBe(200);
    expect((await admin.api('PUT', '/api/admin/settings', { ...settings, minPlayersPerTeam: 40, maxPlayersPerTeam: 20 })).status).toBe(422);
    const log = await must(service.from('activity_logs').select('action, actor_id').eq('affected_record', `S ${tag}`));
    expect(log.map((l) => l.action).sort()).toEqual(['Created stadium', 'Updated stadium']);
    expect(log[0].actor_id).toBe(admin.id);
  });
});
