import { expect, type Page } from '@playwright/test';

export { account, league, at, service, must, unique, PASSWORD, teamInput } from '../integration/support';

export async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
}

/** Opens a dashboard section from the sidebar, which is behind the menu button on small screens. */
export async function openSection(page: Page, name: string) {
  const menu = page.getByRole('button', { name: 'Open menu' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

export const form = (page: Page) => page.getByRole('dialog');

/** Submits the open form and waits until it has closed, which means the server accepted it. */
export async function submit(page: Page, button: string | RegExp) {
  await form(page).getByRole('button', { name: button }).click();
  await expect(form(page)).toBeHidden({ timeout: 15_000 });
}

export async function expectNoSidewaysScroll(page: Page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(extra, `${page.url()} is wider than the screen`).toBeLessThanOrEqual(0);
}
