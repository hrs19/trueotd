import type { StateRule } from '@otd/engine';

/**
 * DRAFT DATA. Every row is `verified: false`: rates and treatments were compiled
 * from general knowledge and spot-checked against public sources, but each state
 * needs a line-by-line check against its Department of Revenue / DMV before this
 * is treated as authoritative. The UI labels results as estimates and lets users
 * override rates, trade-in and rebate treatment.
 */
export const DATA_AS_OF = '2026-12';

export const STATES: StateRule[] = [
  { code: 'AL', name: 'Alabama', stateRate: 0.02, avgLocalRate: 0.025, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'State auto rate 2%; local auto rates vary by city/county.', verified: false },
  { code: 'AK', name: 'Alaska', stateRate: 0.0, avgLocalRate: 0.018, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'No state tax; some boroughs/cities levy local sales tax.', verified: false },
  { code: 'AZ', name: 'Arizona', stateRate: 0.056, avgLocalRate: 0.028, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'AR', name: 'Arkansas', stateRate: 0.065, avgLocalRate: 0.029, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'CA', name: 'California', stateRate: 0.0725, avgLocalRate: 0.016, tradeIn: 'none', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 850000, notes: 'No trade-in credit. District taxes vary widely by city.', verified: false },
  { code: 'CO', name: 'Colorado', stateRate: 0.029, avgLocalRate: 0.05, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Home-rule cities collect their own tax; rates differ a lot.', verified: false },
  { code: 'CT', name: 'Connecticut', stateRate: 0.0635, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Vehicles over $50,000 are taxed at a higher rate (not modeled).', verified: false },
  { code: 'DE', name: 'Delaware', stateRate: 0.0425, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Delaware charges a 4.25% document fee instead of sales tax.', verified: false },
  { code: 'DC', name: 'District of Columbia', stateRate: 0.06, avgLocalRate: 0.0, tradeIn: 'none', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Excise tax is weight-based (6-8%); trade-in credit not allowed.', verified: false },
  { code: 'FL', name: 'Florida', stateRate: 0.06, avgLocalRate: 0.01, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'County surtax applies only to the first $5,000 (not modeled).', verified: false },
  { code: 'GA', name: 'Georgia', stateRate: 0.07, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'One-time Title Ad Valorem Tax (TAVT), not sales tax.', verified: false },
  { code: 'HI', name: 'Hawaii', stateRate: 0.04, avgLocalRate: 0.005, tradeIn: 'none', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'General excise tax.', verified: false },
  { code: 'ID', name: 'Idaho', stateRate: 0.06, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'IL', name: 'Illinois', stateRate: 0.0625, avgLocalRate: 0.025, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Chicago/Cook County rates are much higher.', verified: false },
  { code: 'IN', name: 'Indiana', stateRate: 0.07, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'IA', name: 'Iowa', stateRate: 0.05, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'One-time registration fee of 5%, not sales tax.', verified: false },
  { code: 'KS', name: 'Kansas', stateRate: 0.065, avgLocalRate: 0.022, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'KY', name: 'Kentucky', stateRate: 0.06, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Motor vehicle usage tax.', verified: false },
  { code: 'LA', name: 'Louisiana', stateRate: 0.05, avgLocalRate: 0.045, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Local rates vary by parish.', verified: false },
  { code: 'ME', name: 'Maine', stateRate: 0.055, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'MD', name: 'Maryland', stateRate: 0.06, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Titling excise tax.', verified: false },
  { code: 'MA', name: 'Massachusetts', stateRate: 0.0625, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'MI', name: 'Michigan', stateRate: 0.06, avgLocalRate: 0.0, tradeIn: { capCents: 1200000 }, rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Trade-in credit capped (about $12,000 in 2026, rising yearly).', verified: false },
  { code: 'MN', name: 'Minnesota', stateRate: 0.065, avgLocalRate: 0.003, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 1250000, notes: 'Motor vehicle sales tax.', verified: false },
  { code: 'MS', name: 'Mississippi', stateRate: 0.05, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'MO', name: 'Missouri', stateRate: 0.04225, avgLocalRate: 0.03, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Local rates vary by city/county.', verified: false },
  { code: 'MT', name: 'Montana', stateRate: 0.0, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'No sales tax; registration fees are higher.', verified: false },
  { code: 'NE', name: 'Nebraska', stateRate: 0.055, avgLocalRate: 0.015, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'NV', name: 'Nevada', stateRate: 0.046, avgLocalRate: 0.0225, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'County rate varies (Clark County is higher).', verified: false },
  { code: 'NH', name: 'New Hampshire', stateRate: 0.0, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'No sales tax; municipal fees on registration.', verified: false },
  { code: 'NJ', name: 'New Jersey', stateRate: 0.06625, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'NM', name: 'New Mexico', stateRate: 0.04, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Motor vehicle excise tax.', verified: false },
  { code: 'NY', name: 'New York', stateRate: 0.04, avgLocalRate: 0.045, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 1750000, notes: 'NYC combined rate is 8.875%.', verified: false },
  { code: 'NC', name: 'North Carolina', stateRate: 0.03, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Highway use tax.', verified: false },
  { code: 'ND', name: 'North Dakota', stateRate: 0.05, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Motor vehicle excise tax.', verified: false },
  { code: 'OH', name: 'Ohio', stateRate: 0.0575, avgLocalRate: 0.015, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'OK', name: 'Oklahoma', stateRate: 0.045, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: '3.25% excise + 1.25% sales tax.', verified: false },
  { code: 'OR', name: 'Oregon', stateRate: 0.005, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'No sales tax; 0.5% privilege tax on new vehicles.', verified: false },
  { code: 'PA', name: 'Pennsylvania', stateRate: 0.06, avgLocalRate: 0.003, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Allegheny 7%, Philadelphia 8%.', verified: false },
  { code: 'RI', name: 'Rhode Island', stateRate: 0.07, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'SC', name: 'South Carolina', stateRate: 0.05, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, taxCapCents: 50000, notes: 'Infrastructure maintenance fee capped at $500.', verified: false },
  { code: 'SD', name: 'South Dakota', stateRate: 0.04, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Motor vehicle excise tax.', verified: false },
  { code: 'TN', name: 'Tennessee', stateRate: 0.07, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Local tax applies to a limited portion of price (not modeled).', verified: false },
  { code: 'TX', name: 'Texas', stateRate: 0.0625, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'State-only motor vehicle sales tax.', verified: false },
  { code: 'UT', name: 'Utah', stateRate: 0.0485, avgLocalRate: 0.022, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'VT', name: 'Vermont', stateRate: 0.06, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Purchase and use tax.', verified: false },
  { code: 'VA', name: 'Virginia', stateRate: 0.0415, avgLocalRate: 0.0, tradeIn: 'none', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Sales and use tax; no trade-in credit.', verified: false },
  { code: 'WA', name: 'Washington', stateRate: 0.065, avgLocalRate: 0.03, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Local rates vary; Seattle is higher.', verified: false },
  { code: 'WV', name: 'West Virginia', stateRate: 0.06, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'WI', name: 'Wisconsin', stateRate: 0.05, avgLocalRate: 0.005, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
  { code: 'WY', name: 'Wyoming', stateRate: 0.04, avgLocalRate: 0.015, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: false },
];
