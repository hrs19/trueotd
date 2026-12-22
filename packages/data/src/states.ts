import type { StateRule } from '@otd/engine';

/**
 * State vehicle tax and fee rules. HOW TO READ `verified`:
 *   true  = the state rate and trade-in treatment agree between two independent
 *           sources (see DATA_SOURCES), or a primary source confirms them.
 *   false = the sources disagree, or only one source covers the rule. The note says why.
 * Not covered by `verified`: local rates are population-weighted averages (a proxy, because
 * the real rate depends on the buyer's city/county), title/registration is a generic estimate,
 * and rebate taxability was NOT verified for any state (no readable source was found).
 * The UI labels results as estimates and lets users override the rate, trade-in and rebate rules.
 */
export const DATA_AS_OF = '2026-12';

export const DATA_SOURCES = [
  { label: 'CarWhere: car sales tax by state (vehicle rates, doc fee caps), updated Nov 2026', url: 'https://www.carwhere.com/car-sales-tax' },
  { label: 'Tax Foundation: 2026 state and local sales tax rates (average local rates)', url: 'https://taxfoundation.org/data/all/state/2026-sales-tax-rates/' },
  { label: 'RivianTrackr: vehicle trade-in sales tax by state, 2026 guide (as of May 2026)', url: 'https://riviantrackr.com/news/vehicle-trade-in-sales-tax-by-state-2026-guide/' },
  { label: 'Texas Comptroller: trade-ins (publication 96-254)', url: 'https://comptroller.texas.gov/taxes/publications/96-254/trade-ins.php' },
];

export const STATES: StateRule[] = [
  { code: 'AL', name: 'Alabama', stateRate: 0.02, avgLocalRate: 0.025, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'State auto rate 2%. Local auto rates vary by city/county.', verified: true },
  { code: 'AK', name: 'Alaska', stateRate: 0.0, avgLocalRate: 0.0182, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'No state tax; some boroughs/cities levy local sales tax.', verified: true },
  { code: 'AZ', name: 'Arizona', stateRate: 0.056, avgLocalRate: 0.0294, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: true },
  { code: 'AR', name: 'Arkansas', stateRate: 0.065, avgLocalRate: 0.0298, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 12900, verified: true },
  { code: 'CA', name: 'California', stateRate: 0.0725, avgLocalRate: 0.0178, tradeIn: 'none', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 8500, notes: 'No trade-in credit. District taxes vary widely by city.', verified: true },
  { code: 'CO', name: 'Colorado', stateRate: 0.029, avgLocalRate: 0.0499, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Home-rule cities collect their own tax; rates differ a lot.', verified: true },
  { code: 'CT', name: 'Connecticut', stateRate: 0.0635, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Vehicles over $50,000 are taxed at 7.75% (not modeled).', verified: true },
  { code: 'DE', name: 'Delaware', stateRate: 0.0425, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Document fee instead of sales tax. Sources disagree: 4.25% vs 5.25%.', verified: false },
  { code: 'DC', name: 'District of Columbia', stateRate: 0.06, avgLocalRate: 0.0, tradeIn: 'none', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Excise tax is weight-based (6-8%); no trade-in credit.', verified: true },
  { code: 'FL', name: 'Florida', stateRate: 0.06, avgLocalRate: 0.0098, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'County surtax applies only to the first $5,000 (not modeled). Trade-in must be on the same contract.', verified: true },
  { code: 'GA', name: 'Georgia', stateRate: 0.07, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'One-time Title Ad Valorem Tax (TAVT), not sales tax.', verified: true },
  { code: 'HI', name: 'Hawaii', stateRate: 0.04, avgLocalRate: 0.005, tradeIn: 'none', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'General excise tax; no trade-in deduction.', verified: true },
  { code: 'ID', name: 'Idaho', stateRate: 0.06, avgLocalRate: 0.0003, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: true },
  { code: 'IL', name: 'Illinois', stateRate: 0.0625, avgLocalRate: 0.0273, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 37763, notes: 'Chicago/Cook County rates are much higher.', verified: true },
  { code: 'IN', name: 'Indiana', stateRate: 0.07, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: true },
  { code: 'IA', name: 'Iowa', stateRate: 0.05, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 18000, notes: 'One-time 5% fee, not sales tax.', verified: true },
  { code: 'KS', name: 'Kansas', stateRate: 0.065, avgLocalRate: 0.0221, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: true },
  { code: 'KY', name: 'Kentucky', stateRate: 0.06, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Motor vehicle usage tax. Sources disagree on trade-in credit (one says none); check before relying on it.', verified: false },
  { code: 'LA', name: 'Louisiana', stateRate: 0.05, avgLocalRate: 0.0513, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 42500, notes: 'Local rates vary by parish.', verified: true },
  { code: 'ME', name: 'Maine', stateRate: 0.055, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: true },
  { code: 'MD', name: 'Maryland', stateRate: 0.065, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 80000, notes: 'Titling excise tax: sources show 6% and 6.5% (6.5% used). Sources disagree on trade-in credit.', verified: false },
  { code: 'MA', name: 'Massachusetts', stateRate: 0.0625, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Trade-in credit only at dealers registered as MA vendors.', verified: true },
  { code: 'MI', name: 'Michigan', stateRate: 0.06, avgLocalRate: 0.0, tradeIn: { capCents: 1200000 }, rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 28000, notes: 'Trade-in credit capped (about $12,000 in 2026, rising yearly); cap found in one source only.', verified: false },
  { code: 'MN', name: 'Minnesota', stateRate: 0.06875, avgLocalRate: 0.003, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 35000, notes: 'Sources disagree on the vehicle rate (6.5% vs 6.875%); 6.875% used. Local transit taxes may apply.', verified: false },
  { code: 'MS', name: 'Mississippi', stateRate: 0.05, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: true },
  { code: 'MO', name: 'Missouri', stateRate: 0.04225, avgLocalRate: 0.0422, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 58500, notes: 'Local rates vary by city/county.', verified: true },
  { code: 'MT', name: 'Montana', stateRate: 0.0, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'No sales tax; registration fees are higher.', verified: true },
  { code: 'NE', name: 'Nebraska', stateRate: 0.055, avgLocalRate: 0.0148, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: true },
  { code: 'NV', name: 'Nevada', stateRate: 0.046, avgLocalRate: 0.0364, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Includes the mandatory 2.25% county portion; Clark County is higher.', verified: true },
  { code: 'NH', name: 'New Hampshire', stateRate: 0.0, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'No sales tax; municipal fees on registration.', verified: true },
  { code: 'NJ', name: 'New Jersey', stateRate: 0.06625, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: true },
  { code: 'NM', name: 'New Mexico', stateRate: 0.04, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Motor vehicle excise tax.', verified: true },
  { code: 'NY', name: 'New York', stateRate: 0.04, avgLocalRate: 0.0454, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 17500, notes: 'NYC combined rate is 8.875%.', verified: true },
  { code: 'NC', name: 'North Carolina', stateRate: 0.03, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, taxCapCents: 200000, notes: 'Highway use tax; total reportedly capped at $2,000 (single source).', verified: true },
  { code: 'ND', name: 'North Dakota', stateRate: 0.05, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Motor vehicle excise tax.', verified: true },
  { code: 'OH', name: 'Ohio', stateRate: 0.0575, avgLocalRate: 0.0154, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 38700, verified: true },
  { code: 'OK', name: 'Oklahoma', stateRate: 0.045, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: '3.25% excise + 1.25% sales tax.', verified: true },
  { code: 'OR', name: 'Oregon', stateRate: 0.005, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 25000, notes: 'No sales tax; 0.5% privilege tax on new vehicles.', verified: true },
  { code: 'PA', name: 'Pennsylvania', stateRate: 0.06, avgLocalRate: 0.0034, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 47700, notes: 'Allegheny 7%, Philadelphia 8%.', verified: true },
  { code: 'RI', name: 'Rhode Island', stateRate: 0.07, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 42000, verified: true },
  { code: 'SC', name: 'South Carolina', stateRate: 0.05, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, taxCapCents: 50000, notes: 'Infrastructure maintenance fee capped at $500.', verified: true },
  { code: 'SD', name: 'South Dakota', stateRate: 0.04, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Motor vehicle excise tax.', verified: true },
  { code: 'TN', name: 'Tennessee', stateRate: 0.07, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Local tax applies to a limited portion of price and is not modeled.', verified: true },
  { code: 'TX', name: 'Texas', stateRate: 0.0625, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'State-only motor vehicle sales tax. Trade-in must be on the same transaction (comptroller publication 96-254).', verified: true },
  { code: 'UT', name: 'Utah', stateRate: 0.0485, avgLocalRate: 0.0257, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Includes the 1.25% statewide local portion plus average local tax.', verified: true },
  { code: 'VT', name: 'Vermont', stateRate: 0.06, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, notes: 'Purchase and use tax.', verified: true },
  { code: 'VA', name: 'Virginia', stateRate: 0.0415, avgLocalRate: 0.0, tradeIn: 'none', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 25000, notes: 'Sales and use tax; no trade-in credit.', verified: true },
  { code: 'WA', name: 'Washington', stateRate: 0.065, avgLocalRate: 0.0307, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 20000, notes: 'Local rates vary; Seattle is higher.', verified: true },
  { code: 'WV', name: 'West Virginia', stateRate: 0.06, avgLocalRate: 0.0, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, docFeeCapCents: 25000, notes: 'Trade-in credit when sold through a licensed dealer.', verified: true },
  { code: 'WI', name: 'Wisconsin', stateRate: 0.05, avgLocalRate: 0.0072, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: true },
  { code: 'WY', name: 'Wyoming', stateRate: 0.04, avgLocalRate: 0.0139, tradeIn: 'full', rebateReducesTax: false, docFeeTaxable: true, titleRegCents: 35000, verified: true },
];
