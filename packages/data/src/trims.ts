import { VEHICLES, type Kind, type VehicleModel } from './vehicles';

/**
 * Common US trim names for the top sellers, written by hand. Trim lists change every model year and
 * can differ by year and powertrain, so treat these as a picker aid and confirm against the listing.
 * No price data is attached: the user supplies the new price of the exact trim.
 */
export const TRIMS: Record<string, string[]> = {
  f150: ['XL', 'XLT', 'Lariat', 'King Ranch', 'Platinum', 'Limited', 'Tremor', 'Raptor'],
  silverado: ['WT', 'Custom', 'LT', 'RST', 'LT Trail Boss', 'LTZ', 'High Country', 'ZR2'],
  rav4: ['LE', 'XLE', 'XLE Premium', 'Adventure', 'TRD Off-Road', 'Limited', 'XSE', 'Woodland'],
  crv: ['LX', 'EX', 'Sport', 'EX-L', 'Sport-L', 'Sport Touring', 'Touring', 'TrailSport'],
  ram1500: ['Tradesman', 'Big Horn', 'Lone Star', 'Laramie', 'Rebel', 'Limited', 'TRX'],
  sierra: ['Pro', 'SLE', 'Elevation', 'SLT', 'AT4', 'Denali'],
  equinox: ['LS', 'LT', 'RS', 'Activ'],
  modely: ['Standard', 'Long Range', 'Performance'],
  camry: ['LE', 'SE', 'XLE', 'XSE'],
  tacoma: ['SR', 'SR5', 'TRD Sport', 'TRD Off-Road', 'Limited', 'TRD Pro', 'Trailhunter'],
  corolla: ['L', 'LE', 'SE', 'XSE', 'Nightshade'],
  civic: ['LX', 'Sport', 'EX', 'Sport Touring', 'Touring', 'Si', 'Type R'],
  tucson: ['SE', 'SEL', 'XRT', 'N Line', 'Limited'],
  explorer: ['Active', 'ST-Line', 'Platinum', 'ST', 'Tremor', 'King Ranch'],
  rogue: ['S', 'SV', 'SL', 'Platinum', 'Rock Creek'],
  grandcherokee: ['Laredo', 'Altitude', 'Limited', 'Overland', 'Summit', 'Trailhawk', '4xe'],
  trax: ['LS', '1RS', 'LT', '2RS', 'Activ'],
  crosstrek: ['Base', 'Premium', 'Sport', 'Limited', 'Wilderness'],
  sportage: ['LX', 'EX', 'SX', 'X-Line', 'X-Pro', 'SX Prestige'],
  forester: ['Base', 'Premium', 'Sport', 'Limited', 'Touring', 'Wilderness'],
  model3: ['Standard', 'Long Range', 'Performance'],
  wrangler: ['Sport', 'Sport S', 'Willys', 'Sahara', 'Rubicon', 'Rubicon X', '4xe'],
  outback: ['Base', 'Premium', 'Limited', 'Onyx Edition', 'Wilderness', 'Touring'],
  maverick: ['XL', 'XLT', 'Lariat', 'Tremor'],
  accord: ['LX', 'EX', 'Sport', 'EX-L', 'Sport-L', 'Touring'],
  highlander: ['L', 'LE', 'XLE', 'Limited', 'Platinum'],
};

export interface VinFacts {
  make: string;
  model: string;
  electrification?: string;
  fuelPrimary?: string;
  fuelSecondary?: string;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
/** Suffixes that still denote the same vehicle (so "Corolla Cross" does NOT match "Corolla"). */
const SAME_VEHICLE_SUFFIX = new Set(['', 'lightning', 'ev', 'hybrid', 'prime', '4xe', 'ld', 'classic']);

export function powertrainKind(f: Pick<VinFacts, 'electrification' | 'fuelPrimary' | 'fuelSecondary'>): Kind {
  const t = `${f.electrification ?? ''} ${f.fuelSecondary ?? ''}`.toLowerCase();
  const primary = (f.fuelPrimary ?? '').toLowerCase();
  if (/plug/.test(t) || /phev/.test(t)) return 'phev';
  if (/\bbev\b|battery electric/.test(t) || primary === 'electric') return 'ev';
  if (/hybrid|hev/.test(t)) return 'hybrid';
  return 'gas';
}

/** Map NHTSA vPIC decode output onto our model stack and powertrain variant. */
export function matchVehicle(f: VinFacts): { model: VehicleModel | null; variantId: string | null; kind: Kind } {
  const kind = powertrainKind(f);
  const make = norm(f.make);
  const model = norm(f.model);
  const found = VEHICLES.find((m) => {
    const [first, ...rest] = m.name.split(' ');
    if (norm(first!) !== make) return false;
    const key = norm(rest.join(' '));
    return model === key || (model.startsWith(key) && SAME_VEHICLE_SUFFIX.has(model.slice(key.length)));
  });
  if (!found) return { model: null, variantId: null, kind };
  const variant = found.variants.find((v) => v.kind === kind) ?? found.variants[0]!;
  return { model: found, variantId: variant.id, kind };
}
