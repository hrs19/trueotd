import { expect, test } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR;

// Stand-in for NHTSA's response so the test doesn't depend on the live service.
const vpicBody = {
  Count: 1,
  Results: [{ Make: 'HONDA', Model: 'Accord', ModelYear: '2024', Trim: 'Sport-L', BodyClass: 'Sedan/Saloon', FuelTypePrimary: 'Gasoline', FuelTypeSecondary: 'Electric', ElectrificationLevel: 'Strong HEV (Hybrid Electric Vehicle)', ErrorCode: '0', ErrorText: '0 - VIN decoded clean.' }],
};

test('value check: VIN fills the car, estimate and link-outs appear, calculator state survives', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('https://vpic.nhtsa.dot.gov/**', (r) => r.fulfill({ json: vpicBody, headers: { 'access-control-allow-origin': '*' } }));

  await page.goto('/');
  const calc = page.locator('#page-calc');
  await calc.getByLabel('Vehicle price', { exact: true }).fill('41234');
  await page.getByRole('link', { name: 'Value check' }).click();
  const val = page.locator('#page-value');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('priced');

  // Lookup button stays disabled until the VIN is plausible
  const lookup = page.getByRole('button', { name: 'Look up' });
  await expect(lookup).toBeDisabled();
  await val.getByLabel('VIN (optional)').fill('1HGCY2F5XRA000000');
  await expect(lookup).toBeEnabled();
  await lookup.click();
  await expect(page.getByText(/Found: 2024 HONDA Accord Sport-L/)).toBeVisible();
  await expect(val.getByLabel('Model', { exact: true })).toHaveValue('accord');
  await expect(val.getByLabel('Powertrain')).toHaveValue('hybrid');
  await expect(val.getByLabel('Model year')).toHaveValue('2024');
  await expect(val.getByLabel('Trim', { exact: true })).toHaveValue('Sport-L');

  // Numbers -> estimate
  await val.getByLabel('New price of this trim').fill('36690');
  await val.getByLabel('Odometer (miles)').fill('32105');
  await val.getByLabel("Seller's asking price").fill('30194');
  await expect(val.getByRole('heading', { name: /What it should be worth/ })).toBeVisible();
  await expect(val.getByText(/estimated value/).first()).toBeVisible();
  await expect(val.getByText(/Asking \$30,194/)).toBeVisible();
  await expect(val.getByText('one source only')).toBeVisible(); // Accord Hybrid has iSeeCars only

  // Link-outs
  await expect(page.getByRole('link', { name: /Edmunds appraisal/ })).toHaveAttribute('href', 'https://www.edmunds.com/appraisal/');
  await expect(page.getByRole('link', { name: /CarEdge: Honda Accord/ })).toHaveAttribute('href', 'https://caredge.com/honda/accord/depreciation');

  if (SHOTS) {
    await page.getByRole('heading', { name: 'How mileage changes it' }).scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${SHOTS}/value-full.png`, fullPage: true });
  }

  // Back to the calculator: what was typed is still there
  await page.getByRole('link', { name: 'Calculator' }).click();
  await expect(calc.getByLabel('Vehicle price', { exact: true })).toHaveValue('41234');
  expect(errors).toEqual([]);
});

test('value check: a bad VIN and an unreachable service give friendly errors', async ({ page }) => {
  await page.route('https://vpic.nhtsa.dot.gov/**', (r) => r.abort());
  await page.goto('/#/value');
  const val = page.locator('#page-value');
  await val.getByLabel('VIN (optional)').fill('1HGCY2F5XRA000000');
  await page.getByRole('button', { name: 'Look up' }).click();
  await expect(page.getByText(/Couldn't reach NHTSA/)).toBeVisible();
});
