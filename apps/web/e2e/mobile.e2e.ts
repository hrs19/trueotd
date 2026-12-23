import { expect, test } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test('sections reveal even if the scroll trigger never fires', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(4000);
  const opacities = await page.locator('section.section').evaluateAll((els) => els.map((e) => Number(getComputedStyle(e).opacity)));
  expect(opacities.length).toBeGreaterThan(3);
  expect(opacities.every((o) => o === 1)).toBe(true);
});

test('mobile: no horizontal overflow, everything reachable', async ({ page }) => {
  await page.goto('/');
  const ys = await page.getByRole('radio', { name: /^\d+ mo$/ }).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(ys).toHaveLength(5);
  expect(new Set(ys).size).toBe(1);
  for (const name of [/Fees, rebates/, /Add-ons/, /Tax rules/]) await page.getByText(name).first().click();
  await page.getByRole('button', { name: /GAP/ }).click();
  await page.getByLabel('Quoted monthly payment').fill('800');
  await page.getByRole('button', { name: 'Compare with a used car' }).click();
  await page.getByText('Estimate a fair used price').click();
  await page.getByRole('radio', { name: /Toyota RAV4/ }).click();
  await page.getByLabel('Model year').selectOption('2023');
  for (let y = 0; y < 9000; y += 600) { await page.mouse.wheel(0, 600); await page.waitForTimeout(80); }
  await page.waitForTimeout(900);

  const overflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  const offenders = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.stack')).slice(0, 8).map((e) => `${e.tagName}.${(e as HTMLElement).className?.toString().slice(0, 40)}`));
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/mobile-full.png`, fullPage: true });
  if (SHOTS) {
    for (const [i, name] of ['Where the money goes', 'What financing really costs', 'Decode the dealer', 'Value over time'].entries()) {
      await page.getByRole('heading', { name: new RegExp(name) }).first().scrollIntoViewIfNeeded();
      await page.mouse.wheel(0, -20);
      await page.waitForTimeout(1300);
      await page.screenshot({ path: `${SHOTS}/mv-${i}.png` });
    }
    await page.evaluate(() => scrollTo(0, 700));
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${SHOTS}/mv-bar.png` });
  }
  if (SHOTS) {
    await page.locator('.stack').scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${SHOTS}/mv-stack.png` });
    await page.locator('.gauge').scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollBy(0, -250));
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${SHOTS}/mv-gauge.png` });
    await page.evaluate(() => scrollTo(0, 380));
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${SHOTS}/mv-chips.png`, clip: { x: 0, y: 0, width: 390, height: 640 } });
  }
  await page.evaluate(() => scrollTo(0, 700));
  await page.waitForTimeout(700);
  await expect(page.locator('.minibar.on')).toBeVisible();
  expect(offenders).toEqual([]);
  expect(overflow.sw).toBeLessThanOrEqual(overflow.cw);
});

test('mobile: Value check page has no horizontal overflow and the header fits', async ({ page }) => {
  await page.route('https://vpic.nhtsa.dot.gov/**', (r) => r.fulfill({ json: { Results: [{ Make: 'HONDA', Model: 'Accord', ModelYear: '2024', Trim: 'Sport-L', ElectrificationLevel: 'Strong HEV (Hybrid Electric Vehicle)', FuelTypePrimary: 'Gasoline', FuelTypeSecondary: 'Electric', BodyClass: 'Sedan/Saloon', ErrorText: '0' }] }, headers: { 'access-control-allow-origin': '*' } }));
  await page.goto('/#/value');
  const val = page.locator('#page-value');
  await val.getByLabel('VIN (optional)').fill('1HGCY2F5XRA000000');
  await val.getByRole('button', { name: 'Look up' }).click();
  await expect(val.getByText(/Found: 2024/)).toBeVisible();
  await val.getByLabel('New price of this trim').fill('36690');
  await val.getByLabel('Odometer (miles)').fill('32105');
  await val.getByLabel("Seller's asking price").fill('30194');
  await expect(val.getByRole('heading', { name: /How mileage changes it/ })).toBeVisible();
  for (let y = 0; y < 3000; y += 500) { await page.mouse.wheel(0, 500); await page.waitForTimeout(80); }
  if (SHOTS) {
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${SHOTS}/mv-value-top.png` });
    await val.getByRole('heading', { name: /How mileage changes it/ }).scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${SHOTS}/mv-value-chart.png` });
  }
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  const offenders = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => !e.closest('[hidden]') && e.getBoundingClientRect().right > innerWidth + 1).slice(0, 8).map((e) => `${e.tagName}.${(e as HTMLElement).className?.toString().slice(0, 40)}`));
  expect(offenders).toEqual([]);
  expect(m.sw).toBeLessThanOrEqual(m.cw);
});
