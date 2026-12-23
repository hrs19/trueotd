import { expect, test } from '@playwright/test';

// Optional smoke test against a deployed site with the REAL NHTSA service (no mocks):
//   LIVE_URL=https://hrs19.github.io/trueotd pnpm e2e live
test.skip(!process.env.LIVE_URL, 'set LIVE_URL to run against a deployed site');

test('live: VIN lookup works from the deployed origin under its CSP', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${process.env.LIVE_URL}/#/value`);
  const val = page.locator('#page-value');
  await val.getByLabel('VIN (optional)').fill('1HGCV1F34LA000000');
  await val.getByRole('button', { name: 'Look up' }).click();
  await expect(val.getByText(/Found: 2020 HONDA Accord/)).toBeVisible({ timeout: 20000 });
  await expect(val.getByLabel('Model year')).toHaveValue('2020');
  expect(errors.filter((e) => /Content Security Policy|CORS/i.test(e))).toEqual([]);
});
