import { expect, test } from '@playwright/test';
import { account, at, form, openSection, PASSWORD, signIn, submit, unique } from './support';

/** One season, from empty to published standings, done only through the screens. */
test('an admin sets up a league and its manager runs it', async ({ page, browser }) => {
  test.setTimeout(150_000);
  const id = unique();
  const names = { district: `District ${id}`, stadium: `Ground ${id}`, competition: `League ${id}`, home: `Home ${id}`, away: `Away ${id}` };
  const managerEmail = `manager-${id}@test.local`;
  const admin = await account('system_admin', false);
  const openForm = async (button: string) => page.getByRole('main').getByRole('button', { name: button }).first().click();

  await test.step('admin creates district, stadium, competition and manager', async () => {
    await signIn(page, admin.email, PASSWORD);
    await expect(page).toHaveURL(/\/admin/);

    await openSection(page, 'Districts');
    await openForm('+ Add District');
    await form(page).getByLabel('District Name').fill(names.district);
    await form(page).getByLabel('District Code').fill(id.slice(0, 5));
    await submit(page, 'Save District');
    await expect(page.getByRole('heading', { name: names.district })).toBeVisible();

    await openSection(page, 'Stadiums');
    await openForm('+ Register Stadium');
    await form(page).getByLabel('Stadium Name').fill(names.stadium);
    await form(page).getByLabel('District *').selectOption({ label: names.district });
    await form(page).getByLabel('Full Name').fill('Ground Keeper');
    await submit(page, 'Save Stadium');
    await expect(page.getByText(names.stadium).first()).toBeVisible();

    await openSection(page, 'Competitions');
    await openForm('+ New Competition');
    await form(page).getByLabel('Competition Name').fill(names.competition);
    await form(page).getByLabel('Format').selectOption('Round-Robin');
    await form(page).getByLabel('Status').selectOption('Active');
    await submit(page, 'Save Competition');
    await expect(page.getByRole('heading', { name: names.competition })).toBeVisible();

    await openSection(page, 'League Managers');
    await openForm('+ Register League Manager');
    await form(page).getByLabel('Full Name').fill('Season Manager');
    await form(page).getByLabel('Username / Official Email').fill(managerEmail);
    await form(page).getByLabel('Password *', { exact: true }).fill(PASSWORD);
    await form(page).getByLabel('Repeat Password').fill('Different-1');
    await form(page).getByLabel(new RegExp(names.competition)).check();
    await form(page).getByRole('button', { name: 'Register League Manager' }).click();
    await expect(form(page).getByRole('alert')).toContainText('not the same');
    await form(page).getByLabel('Repeat Password').fill(PASSWORD);
    await form(page).getByRole('button', { name: 'Register League Manager' }).click();
    await expect(form(page)).toContainText('can sign in');
    await form(page).getByRole('button', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  await test.step('manager registers and approves teams', async () => {
    await signIn(page, managerEmail, PASSWORD);
    await expect(page).toHaveURL(/\/manager/);
    await openSection(page, 'Teams');
    // Only the System Admin manages stadiums.
    await expect(page.getByRole('button', { name: 'Teams', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Stadiums', exact: true })).toHaveCount(0);
    for (const [i, name] of [names.home, names.away].entries()) {
      await openForm('+ Add Team');
      await form(page).getByLabel('Team Name').fill(name);
      await form(page).getByLabel('Club Code').fill(`T${i}`);
      await form(page).getByLabel('District *').selectOption({ label: names.district });
      await form(page).getByLabel('Head Coach Full Name').fill(`Coach ${i}`);
      await form(page).getByLabel('Head Coach Phone Number').fill('+252 63 4000000');
      if (i === 0) {
        await form(page).getByLabel('Logo Image').setInputFiles({
          name: 'logo.png', mimeType: 'image/png',
          buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
        });
      }
      await submit(page, 'Register Team');
      const row = page.getByRole('row', { name: new RegExp(name) });
      await row.getByRole('button', { name: 'Approve' }).click();
      const confirm = page.getByRole('dialog');
      if (await confirm.isVisible()) await confirm.getByRole('button', { name: /Approve|Confirm/ }).click();
      await expect(row).toContainText('Approved');
    }
    await expect(page.getByRole('img', { name: `${names.home} logo` })).toBeVisible();
  });

  await test.step('manager schedules matches, and a clash is refused', async () => {
    await openSection(page, 'Fixtures & Scheduling');
    const schedule = async (time: string) => {
      await openForm('+ Create Fixture');
      await form(page).getByLabel('Home Team').selectOption({ label: names.home });
      await form(page).getByLabel('Away Team').selectOption({ label: names.away });
      await form(page).getByLabel('Assigned Stadium').selectOption({ label: names.stadium });
      await form(page).getByLabel('Match Date').fill(at(-1).date);
      await form(page).getByLabel('Kickoff Time').fill(time);
    };
    await schedule('16:00');
    await expect(form(page)).toContainText('No team or stadium conflicts');
    await submit(page, 'Create Fixture');

    await schedule('17:00');
    await expect(form(page)).toContainText('Scheduling conflict');
    await expect(form(page).getByRole('button', { name: 'Create Fixture' })).toBeDisabled();
    await form(page).getByRole('button', { name: /^Use / }).first().click();
    await expect(form(page)).toContainText('No team or stadium conflicts');
    await form(page).getByRole('button', { name: 'Cancel' }).click();
  });

  await test.step('manager confirms the result, a card and an announcement', async () => {
    await openSection(page, 'Matches & Results');
    await page.getByRole('main').getByRole('button', { name: /Enter Result|Record|Confirm Result/ }).first().click();
    await form(page).getByLabel(`${names.home} (home)`).fill('2');
    await form(page).getByLabel(`${names.away} (away)`).fill('0');
    for (const minute of ['10', '80']) {
      await form(page).getByLabel('Player Name').first().fill('Striker One');
      await form(page).getByLabel('Minute', { exact: true }).fill(minute);
      await form(page).getByRole('button', { name: 'Add goal scorer' }).click();
    }
    await submit(page, 'Confirm Final Result');

    await openSection(page, 'Disciplinary Records');
    await openForm('+ Log Card Incident');
    await form(page).getByLabel('Player Name').fill('Tough Tackler');
    await form(page).getByLabel('Card').selectOption('Red');
    await submit(page, 'Record Card');
    await expect(page.getByText('2 matches left')).toBeVisible();

    await openSection(page, 'Announcements');
    await openForm('+ New Announcement');
    await form(page).getByLabel('Announcement Title').fill(`Notice ${id}`);
    await form(page).getByLabel('Notice Details').fill('Gates open at 15:00.');
    await submit(page, 'Publish');
  });

  await test.step('manager exports reports', async () => {
    await openSection(page, 'Reports');
    for (const [button, extension] of [['Export PDF', 'pdf'], ['Export Excel', 'xlsx']]) {
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: button }).click();
      expect((await download).suggestedFilename()).toMatch(new RegExp(`\\.${extension}$`));
    }
  });

  await test.step('visitors see everything without a login', async () => {
    const visitor = await (await browser.newContext()).newPage();
    await visitor.goto('/');
    await visitor.getByText(names.competition).last().click();
    const nav = visitor.getByRole('banner').getByRole('navigation').first();
    await nav.getByText('Results', { exact: true }).click();
    await expect(visitor.getByRole('main')).toContainText('2 - 0');
    await nav.getByText('Standings', { exact: true }).click();
    await expect(visitor.getByRole('row', { name: new RegExp(names.home) })).toContainText('3');
    await nav.getByText('Statistics', { exact: true }).click();
    await expect(visitor.getByRole('main')).toContainText('Striker One');
    await expect(visitor.getByRole('main')).toContainText('Tough Tackler');
    await nav.getByText('Announcements', { exact: true }).click();
    await expect(visitor.getByRole('main')).toContainText(`Notice ${id}`);
  });
});
