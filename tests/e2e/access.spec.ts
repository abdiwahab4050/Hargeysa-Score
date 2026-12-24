import { expect, test } from '@playwright/test';
import { account, form, must, PASSWORD, service, signIn } from './support';

test('dashboards need the right account', async ({ page }) => {
  for (const path of ['/admin', '/manager']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login/);
  }
  const manager = await account('league_manager', false);
  await signIn(page, manager.email, 'wrong-password-1');
  await expect(page.getByRole('alert').filter({ hasText: 'not correct' })).toBeVisible();

  await signIn(page, manager.email, PASSWORD);
  await expect(page).toHaveURL(/\/manager/);
  await expect(page.getByText('No Competition Assigned')).toBeVisible();
  await page.goto('/admin');
  await expect(page).not.toHaveURL(/\/admin/);

  // Suspension takes effect on the next request, not at the next login.
  await must(service.from('profiles').update({ status: 'Suspended' }).eq('id', manager.id).select());
  await page.goto('/manager');
  await expect(page).toHaveURL(/\/login/);
});

test('an admin suspends a manager only after confirming', async ({ page }) => {
  const admin = await account('system_admin', false);
  const manager = await account('league_manager', false);
  await signIn(page, admin.email, PASSWORD);
  await page.waitForURL(/\/admin/);
  await page.goto('/admin?section=managers');
  await page.getByLabel('Search League Managers').fill(manager.email);
  const row = page.getByRole('row', { name: new RegExp(manager.email) });
  await row.getByRole('combobox').selectOption('Suspended');
  await form(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(row.getByRole('combobox')).toHaveValue('Active');
  await row.getByRole('combobox').selectOption('Suspended');
  await form(page).getByRole('button', { name: 'Suspend' }).click();
  await expect(row.getByRole('combobox')).toHaveValue('Suspended');
});

test('a forgotten password is reset through the emailed link', async ({ page, request }) => {
  const mailbox = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';
  const manager = await account('league_manager', false);
  await page.goto('/login');
  await page.getByText('Forgot Password?').click();
  await page.getByLabel(/Email/).last().fill(manager.email);
  await page.getByRole('button', { name: /Send|Reset/ }).last().click();

  let link = '';
  await expect(async () => {
    const found = await (await request.get(`${mailbox}/api/v1/search?query=to:${manager.email}`)).json();
    const mail = await (await request.get(`${mailbox}/api/v1/message/${found.messages[0].ID}`)).json();
    link = mail.HTML.match(/href="([^"]*reset-password[^"]*)"/)[1].replaceAll('&amp;', '&');
  }).toPass({ timeout: 15_000 });

  await page.goto(link);
  const fields = page.locator('input[type=password]');
  await fields.nth(0).fill('Brand-new-2027');
  await fields.nth(1).fill('Brand-new-2027');
  await page.locator('button[type=submit]').click();
  await expect(page.getByText(/password (has been |was |is )?(changed|updated|saved)|sign in|log in/i).first()).toBeVisible();
  await signIn(page, manager.email, 'Brand-new-2027');
  await expect(page).toHaveURL(/\/manager/);
});

test('unknown addresses are not found', async ({ page }) => {
  for (const path of ['/nope', '/teams/anything']) expect((await page.goto(path))?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
});
