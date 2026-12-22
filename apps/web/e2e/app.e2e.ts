import { expect, test } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR;

test('core flow: price -> OTD -> APR decoder -> compare -> theme', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('true');

  const otd = page.locator('.receipt .big');
  await expect(otd).not.toHaveText('$0');
  const before = await otd.textContent();

  // ZIP selects the state; California has no trade-in credit and higher tax.
  await page.getByLabel('ZIP code').fill('90210');
  await expect(page.getByLabel('State')).toHaveValue('CA');
  await expect(otd).not.toHaveText(before!);

  // Price change updates OTD.
  await page.getByLabel('Vehicle price', { exact: true }).fill('50000');
  await expect(otd).toHaveText(/\$5\d,\d{3}/);

  // Reverse solver: a 60-month $700 quote must produce an APR pin.
  await page.getByLabel('Quoted monthly payment').fill('900');
  await expect(page.locator('.gauge .pin')).toBeVisible();
  await expect(page.locator('.verdict').first()).toContainText('APR');

  // Compare
  await page.getByRole('button', { name: 'Compare with a used car' }).click();
  await expect(page.getByText('Used is')).toBeVisible();

  // Used-car value estimate from year + miles
  await page.getByText('Estimate a fair used price').click();
  await page.getByRole('radio', { name: /Toyota RAV4/ }).click();
  await page.getByLabel('Model year').selectOption('2023');
  await page.getByLabel('Odometer (miles)').fill('30000');
  await expect(page.getByText('estimated fair value')).toBeVisible();
  await expect(page.getByText('Buy this used, keep 5 years')).toBeVisible();
  // Powertrain variants: Accord Hybrid should show a different (higher) depreciation than gas
  await page.getByRole('radio', { name: /Honda Accord/ }).click();
  const gasChip = await page.getByRole('radio', { name: /^Gas · Gas/ }).textContent();
  await page.getByRole('radio', { name: /^Hybrid · Hybrid/ }).click();
  const hybridChip = await page.getByRole('radio', { name: /^Hybrid · Hybrid/ }).textContent();
  const num = (t: string | null) => Number(/(\d+)%/.exec(t ?? '')?.[1]);
  expect(num(hybridChip)).toBeGreaterThan(num(gasChip));
  await expect(page.getByText('iSeeCars 38.0%')).toBeVisible();
  await expect(page.getByText('(one source only)')).toBeVisible(); // CarEdge has no Accord Hybrid page
  await page.getByRole('radio', { name: /^Gas · Gas/ }).click();
  await expect(page.getByText('CarEdge 36.0%')).toBeVisible();
  await expect(page.getByText('(range 31.7%-36.0%)')).toBeVisible();

  // Ownership cost: new vs used net of resale
  await expect(page.getByText('What it really costs to own')).toBeVisible();
  await expect(page.getByText('Cash back at sale').first()).toBeVisible();
  await expect(page.getByText(/Over 5 years,/)).toBeVisible();

  // Theme + dark mode switch
  await page.getByRole('button', { name: 'Crisp' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'apple');
  await page.getByRole('button', { name: 'Toggle dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');

  // Shareable state survives reload.
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByLabel('Vehicle price', { exact: true })).toHaveValue('50000');

  const scrollAll = async () => { for (let y = 0; y < 5000; y += 500) { await page.mouse.wheel(0, 500); await page.waitForTimeout(120); } await page.waitForTimeout(900); };
  if (SHOTS) {
    await scrollAll();
    await page.screenshot({ path: `${SHOTS}/apple-dark-full.png`, fullPage: true });
    await page.getByRole('button', { name: 'Warm' }).click();
    await page.getByRole('button', { name: 'Toggle dark mode' }).click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${SHOTS}/anthropic-light-full.png`, fullPage: true });
    for (const [i, name] of ['Where the money goes', 'What financing really costs', 'New versus used'].entries()) {
      const h = page.getByRole('heading', { name });
      await h.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1200);
      await page.locator('section', { has: h }).screenshot({ path: `${SHOTS}/section-${i}.png` });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `${SHOTS}/mobile.png`, fullPage: true });
  }
  expect(errors).toEqual([]);
});
