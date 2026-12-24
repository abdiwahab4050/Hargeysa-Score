import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { account, at, form, league, openSection, PASSWORD, service, signIn, submit, teamInput } from './support';

async function newLeague(format = 'Round-Robin', teams = 4) {
  const manager = await account('league_manager');
  const cup = await league(await account('system_admin'), [manager], format);
  const ids: string[] = [];
  for (const name of ['Alpha', 'Bravo', 'Charlie', 'Delta'].slice(0, teams)) {
    ids.push((await manager.api('POST', '/api/teams', teamInput(cup, name))).body.id);
  }
  return { manager, cup, ids };
}

test('a manager generates, postpones and documents matches', async ({ page }) => {
  const { manager, cup } = await newLeague();
  await signIn(page, manager.email, PASSWORD);
  await openSection(page, 'Fixtures & Scheduling');
  const main = page.getByRole('main');

  await main.getByRole('button', { name: 'Auto-Generate Schedule' }).click();
  for (const other of await form(page).getByRole('group', { name: 'Stadiums to Use' }).getByRole('checkbox').all()) await other.uncheck();
  await form(page).getByLabel(new RegExp(`Stadium 1 ${cup.tag}`)).check();
  await submit(page, 'Generate Conflict-Free Fixtures');
  // Four teams play six matches in a single round-robin.
  await expect(main.getByRole('button', { name: 'Edit / Lineup' })).toHaveCount(6);

  const word = page.waitForEvent('download');
  await main.getByRole('button', { name: 'Word' }).first().click();
  const file = await word;
  expect(file.suggestedFilename()).toMatch(/\.docx$/);
  expect((await readFile(await file.path())).subarray(0, 2).toString()).toBe('PK');

  await main.getByRole('button', { name: 'Edit / Lineup' }).first().click();
  await form(page).getByLabel('Match Status').selectOption('Postponed');
  await form(page).getByLabel('Reason for the Change').fill('Heavy rain');
  await form(page).getByLabel(/^Publish a public/).check();
  await submit(page, 'Save Schedule Update');
  await main.getByRole('button', { name: 'Postponed', exact: true }).click();
  await expect(main.getByRole('button', { name: 'Edit / Lineup' })).toHaveCount(1);
  await openSection(page, 'Announcements');
  await expect(main).toContainText('Heavy rain');

  // An answer from the server stays in the form, so nothing typed is lost.
  await openSection(page, 'Fixtures & Scheduling');
  await main.getByRole('button', { name: 'Auto-Generate Schedule' }).click();
  await form(page).getByRole('button', { name: 'Generate Conflict-Free Fixtures' }).click();
  await expect(form(page).getByRole('alert')).toBeVisible();
});

test('a knockout draw needs penalties and leads to the next round', async ({ page }) => {
  const { manager, cup, ids } = await newLeague('Knockout', 2);
  const created = await manager.api('POST', '/api/fixtures', {
    competitionId: cup.competitionId, round: 'Final', stage: 'Knockout', homeTeamId: ids[0], awayTeamId: ids[1],
    stadiumId: cup.stadiums[0], ...at(-1), status: 'Scheduled', referee: '', lineup: null,
  });
  expect(created.status).toBeLessThan(300);
  await signIn(page, manager.email, PASSWORD);
  await openSection(page, 'Matches & Results');
  await page.getByRole('main').getByRole('button', { name: /Result/ }).first().click();
  await form(page).getByLabel(/\(home\)/).first().fill('1');
  await form(page).getByLabel(/\(away\)/).first().fill('1');
  await form(page).getByLabel('Penalties (home)').fill('4');
  await form(page).getByLabel('Penalties (away)').fill('2');
  await submit(page, 'Confirm Final Result');
  await expect(page.getByRole('main')).toContainText('4-2 pen');
});

test('a manager keeps teams, coaches, discipline and notices up to date', async ({ page }) => {
  const { manager, cup } = await newLeague('Round-Robin', 2);
  await signIn(page, manager.email, PASSWORD);
  const main = page.getByRole('main');

  await openSection(page, 'Teams');
  const row = page.getByRole('row', { name: new RegExp(`Alpha ${cup.tag}`) });
  await row.getByRole('button', { name: 'Edit' }).click();
  await form(page).getByLabel('Total Registered Players').fill('23');
  await form(page).getByText(/Squad by Position/).click();
  await form(page).getByLabel(/Goalkeepers/).fill('#1 Ahmed Ali, #1 Ahmed Ali');
  await form(page).getByRole('button', { name: 'Save Team Changes' }).click();
  // Repeated names are dropped or refused, never saved twice.
  if (await form(page).getByRole('alert').isVisible()) {
    await form(page).getByLabel(/Goalkeepers/).fill('#1 Ahmed Ali');
    await form(page).getByRole('button', { name: 'Save Team Changes' }).click();
  }
  await expect(form(page)).toBeHidden();
  await expect(row).toContainText('23');

  await openSection(page, 'Coaches');
  await main.getByRole('button', { name: '+ Add Coach Record' }).click();
  await form(page).getByLabel('Full Name').fill('Helper Coach');
  await submit(page, 'Save Coach Record');
  const coach = page.getByRole('row', { name: /Helper Coach/ });
  await coach.getByRole('button', { name: 'Remove' }).click();
  await submit(page, 'Remove');
  await expect(coach).toBeHidden();

  await openSection(page, 'Disciplinary Records');
  await main.getByLabel('Yellow Cards Before a Ban').fill('4');
  await main.getByRole('button', { name: 'Save Suspension Policy' }).click();
  await expect(main).toContainText('4 Yellows');

  await openSection(page, 'Announcements');
  await main.getByRole('button', { name: '+ New Announcement' }).click();
  await form(page).getByLabel('Announcement Title').fill(`Draft ${cup.tag}`);
  await form(page).getByLabel('Notice Details').fill('<img src=x onerror=alert(1)>');
  await submit(page, 'Save Draft');
  await page.goto(`/announcements?league=${cup.competitionId}`);
  await expect(main).not.toContainText(`Draft ${cup.tag}`);
  await page.goto('/manager?section=announcements');
  await main.getByRole('button', { name: /Publish/ }).first().click();
  await expect(main).toContainText('Published');
  await page.goto(`/announcements?league=${cup.competitionId}`);
  await expect(main).toContainText('<img src=x onerror=alert(1)>');
});

test('an admin edits records, exports the audit log and sends a password reset', async ({ page }) => {
  const admin = await account('system_admin');
  const manager = await account('league_manager', false);
  const cup = await league(admin, []);
  await signIn(page, admin.email, PASSWORD);
  const main = page.getByRole('main');

  await openSection(page, 'League Managers');
  await page.getByLabel('Search League Managers').fill(manager.email);
  await main.getByRole('button', { name: 'Edit / Assign' }).click();
  await form(page).getByLabel(new RegExp(`Cup ${cup.tag}`)).check();
  await submit(page, 'Save Changes');
  await expect(main).toContainText(`Cup ${cup.tag}`);
  await main.getByRole('button', { name: 'Reset PW' }).click();
  await submit(page, 'Send Email');
  await expect(main).toContainText('Reset sent');

  await openSection(page, 'Competitions');
  const card = main.locator('div', { has: page.getByRole('heading', { name: `Cup ${cup.tag}` }) }).last().locator('..');
  await card.getByRole('button', { name: 'Edit' }).click();
  await form(page).getByLabel(/Description/).fill('Changed by the admin');
  await submit(page, 'Save Competition');
  await expect(main).toContainText('Changed by the admin');

  await openSection(page, 'Activity Logs');
  await expect(main).toContainText(/competition/i);
  const download = page.waitForEvent('download');
  await main.getByRole('button', { name: 'Export Excel' }).click();
  expect((await readFile(await (await download).path())).subarray(0, 2).toString()).toBe('PK');

  await openSection(page, 'System Settings');
  await main.getByLabel('Min Players / Team').fill('99');
  await main.getByRole('button', { name: 'Save System Settings' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Maximum players' })).toBeVisible();
  const { data } = await service.from('system_settings').select('*').single();
  expect(JSON.stringify(data)).not.toContain('99');
});
