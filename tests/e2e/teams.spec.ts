import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { account, at, expectNoSidewaysScroll, form, league, must, service, teamInput } from './support';

/** Alpha beat Bravo 2-1 (with line-ups), and they meet again. Charlie has not played. */
async function season() {
  const manager = await account('league_manager');
  const cup = await league(await account('system_admin'), [manager]);
  const ids: string[] = [];
  for (const name of ['Alpha', 'Bravo', 'Charlie']) ids.push((await manager.api('POST', '/api/teams', teamInput(cup, name))).body.id);
  const match = async (days: number, home: string, away: string, lineup: object | null) => {
    const saved = await manager.api('POST', '/api/fixtures', {
      competitionId: cup.competitionId, round: 'Matchday 1', stage: 'Round-Robin', homeTeamId: home, awayTeamId: away,
      stadiumId: cup.stadiums[0], ...at(days), status: 'Scheduled', referee: '', lineup,
    });
    expect(saved.status, JSON.stringify(saved.body)).toBeLessThan(300);
  };
  await match(-3, ids[0], ids[1], { homeFormation: '4-4-2', homeStarters: ['Hodan Ali'], awayStarters: ['Omar Jama'], homeSubstitutes: [], awaySubstitutes: [] });
  await must(service.from('fixtures').update({ status: 'Played', home_score: 2, away_score: 1 }).eq('home_team_id', ids[0]).select());
  await match(3, ids[1], ids[0], null);
  return { cup, ids, alpha: `Alpha ${cup.tag}`, bravo: `Bravo ${cup.tag}`, charlie: `Charlie ${cup.tag}` };
}

for (const [size, viewport] of Object.entries({ phone: { width: 390, height: 844 }, desktop: { width: 1366, height: 850 } })) {
  test(`a visitor goes from a match to a team on a ${size}`, async ({ page }) => {
    const { cup, ids, alpha, bravo, charlie } = await season();
    await page.setViewportSize(viewport);
    const main = page.getByRole('main');
    const heading = page.getByRole('heading', { level: 1 });

    // An upcoming match: the team link opens the team, the rest of the card opens the match.
    await page.goto(`/fixtures?league=${cup.competitionId}`);
    await main.getByRole('link', { name: alpha }).click();
    await expect(heading).toHaveText(alpha);
    await expect(page).toHaveURL(new RegExp(`/teams/${ids[0]}\\?match=`));
    const headToHead = main.locator('section', { has: page.getByRole('heading', { name: 'Head to Head' }) });
    await expect(headToHead).toContainText('1 meeting · Goals 2 - 1');
    await expect(main).toContainText('have not been announced yet');
    await expect(main.getByRole('heading', { name: 'Results (1)' })).toBeVisible();
    await expect(main.getByRole('heading', { name: 'Live & Upcoming Fixtures (1)' })).toBeVisible();
    await headToHead.getByLabel('Compare with').selectOption({ label: `vs ${charlie}` });
    await expect(headToHead).toContainText('have not played each other yet');
    await expectNoSidewaysScroll(page);
    // The page hides sideways overflow, so also check that nothing is cut off at the edge.
    const cutOff = await main.locator('a, button, select').evaluateAll((all) => all.filter((el) => el.getBoundingClientRect().right > window.innerWidth).length);
    expect(cutOff).toBe(0);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes[0].target}`)).toEqual([]);

    await page.goBack();
    await expect(heading).toHaveText('Match Fixtures & Schedule');
    await main.getByRole('button', { name: `Details: ${bravo} vs ${alpha}` }).click();
    await expect(form(page)).toContainText('Head to Head');

    // A played match: from its sheet to the other team, with the line-ups of that match.
    await page.goto(`/results?league=${cup.competitionId}`);
    await main.getByRole('button', { name: 'Full match sheet' }).click();
    await expect(form(page)).toContainText('Hodan Ali');
    await form(page).getByRole('link', { name: bravo }).click();
    await expect(form(page)).toBeHidden();
    await expect(heading).toHaveText(bravo);
    await expect(main).toContainText('Omar Jama');
    await expect(headToHead).toContainText('1 meeting · Goals 1 - 2');

    // The address can be shared.
    await page.reload();
    await expect(heading).toHaveText(bravo);
    await expect(page).toHaveTitle(new RegExp(bravo));
  });
}
