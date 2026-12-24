import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { account, expectNoSidewaysScroll, league, PASSWORD, signIn, teamInput } from './support';

const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 820, height: 1180 }, desktop: { width: 1366, height: 850 } };
const PAGES = {
  public: ['/', '/teams', '/fixtures', '/results', '/standings', '/statistics', '/announcements', '/login', '/reset-password'],
  system_admin: ['overview', 'managers', 'competitions', 'districts', 'stadiums', 'reports', 'roles', 'logs', 'settings'].map((s) => `/admin?section=${s}`),
  league_manager: ['overview', 'teams', 'coaches', 'fixtures', 'results', 'scorers', 'disciplinary', 'standings', 'stadiums', 'announcements', 'reports'].map((s) => `/manager?section=${s}`),
};

async function checkScreens(page: Page, paths: string[]) {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(`${page.url()}: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`${page.url()}: ${e.message}`));
  for (const path of paths) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoSidewaysScroll(page);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    for (const v of violations) problems.push(`${path}: ${v.id} ${v.nodes.slice(0, 3).map((n) => n.target + ' ' + (n.any[0]?.message ?? '')).join(' | ')}`);
  }
  expect([...new Set(problems)]).toEqual([]);
}

for (const [size, viewport] of Object.entries(SIZES)) {
  for (const [role, paths] of Object.entries(PAGES)) {
    test(`${role} screens fit and are accessible on a ${size}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      if (role !== 'public') {
        const user = await account(role as 'system_admin' | 'league_manager');
        if (role === 'league_manager') {
          const cup = await league(await account('system_admin'), [user]);
          for (const name of ['Alpha', 'Bravo']) await user.api('POST', '/api/teams', teamInput(cup, name));
        }
        await signIn(page, user.email, PASSWORD);
        await page.waitForURL(/admin|manager/);
      }
      await checkScreens(page, paths);
    });
  }
}
