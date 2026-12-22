/**
 * Top-selling US models, their powertrain variants, and 5-year depreciation.
 *
 * Sales rank: KBB / Automotive News (Jan 2026), calendar 2025. Ford Transit (commercial van) omitted.
 *
 * dep5 = share of the new price lost after 5 years. Two independent sources, each
 * with a different method (so they often disagree by several points):
 *   - iSeeCars: per-model resale pages (actual 5-year-old sales vs new price). Where a model has no
 *     page, the iSeeCars 2026 study headline is used.
 *   - CarEdge: per-model depreciation pages (projected from "selling price when new", ~13,500 mi/yr).
 *     CarEdge has no hybrid/PHEV pages except RAV4 Prime and Wrangler 4xe, so most hybrids are iSeeCars-only.
 * A variant's estimate is the mean of the sources that exist; the min/max is shown as an uncertainty band.
 * Figures were read from the pages on 2026-12-22. Edmunds publishes no free API or data, so it is not used.
 */
export type Kind = 'gas' | 'hybrid' | 'phev' | 'ev';
export type BodyType = 'Pickup' | 'SUV' | 'Sedan' | 'EV';

export interface Variant {
  id: string;
  label: string;
  kind: Kind;
  iseecars?: number;
  caredge?: number;
  note?: string;
}

export interface VehicleModel {
  id: string;
  name: string;
  body: BodyType;
  rank: number;
  variants: Variant[];
}

export interface DepRange {
  low: number;
  mid: number;
  high: number;
  parts: { source: 'iSeeCars' | 'CarEdge'; value: number }[];
}

export const DEP_STUDY_NOTE =
  'Depreciation = share of the new price lost after 5 years, averaged from iSeeCars and CarEdge model pages (their methods differ, so a range is shown).';

const v = (id: string, label: string, kind: Kind, iseecars?: number, caredge?: number, note?: string): Variant => ({ id, label, kind, iseecars, caredge, note });
const m = (rank: number, id: string, name: string, body: BodyType, variants: Variant[]): VehicleModel => ({ rank, id, name, body, variants });

export const VEHICLES: VehicleModel[] = [
  m(1, 'f150', 'Ford F-150', 'Pickup', [v('gas', 'Gas', 'gas', 0.379, 0.5), v('hybrid', 'Hybrid', 'hybrid', 0.436), v('ev', 'Lightning (EV)', 'ev', 0.523, 0.56)]),
  m(2, 'silverado', 'Chevrolet Silverado 1500', 'Pickup', [v('gas', 'Gas', 'gas', 0.421, 0.43)]),
  m(3, 'rav4', 'Toyota RAV4', 'SUV', [v('gas', 'Gas', 'gas', 0.241, 0.28), v('hybrid', 'Hybrid', 'hybrid', 0.227, undefined, 'iSeeCars lists 22.7% on the Hybrid page but 29.8% in a section of the RAV4 page; the dedicated page is used.'), v('phev', 'Prime (plug-in)', 'phev', 0.304, 0.3, 'iSeeCars page is titled "Plug-in Hybrid"; assumed to be the Prime.')]),
  m(4, 'crv', 'Honda CR-V', 'SUV', [v('gas', 'Gas', 'gas', 0.289, 0.29), v('hybrid', 'Hybrid', 'hybrid', 0.344)]),
  m(5, 'ram1500', 'Ram 1500', 'Pickup', [v('gas', 'Gas', 'gas', 0.378, 0.5, 'iSeeCars figure is from the 2026 study (no model page).')]),
  m(6, 'sierra', 'GMC Sierra 1500', 'Pickup', [v('gas', 'Gas', 'gas', 0.393, 0.43)]),
  m(7, 'equinox', 'Chevrolet Equinox', 'SUV', [v('gas', 'Gas', 'gas', 0.466, 0.52), v('ev', 'Equinox EV', 'ev', 0.592, 0.57)]),
  m(8, 'modely', 'Tesla Model Y', 'EV', [v('ev', 'Electric', 'ev', 0.538, 0.61)]),
  m(9, 'camry', 'Toyota Camry', 'Sedan', [v('hybrid', 'Hybrid (all 2025+)', 'hybrid', 0.363, 0.36, 'The Camry is hybrid-only from 2025; older years were gas. iSeeCars labels its chart "hybrid".')]),
  m(10, 'tacoma', 'Toyota Tacoma', 'Pickup', [v('gas', 'Gas', 'gas', 0.184, 0.22), v('hybrid', 'Hybrid', 'hybrid', 0.241)]),
  m(11, 'corolla', 'Toyota Corolla', 'Sedan', [v('gas', 'Gas', 'gas', 0.275, 0.33), v('hybrid', 'Hybrid', 'hybrid', 0.296)]),
  m(12, 'civic', 'Honda Civic', 'Sedan', [v('gas', 'Gas', 'gas', 0.245, 0.29), v('hybrid', 'Hybrid', 'hybrid', 0.327)]),
  m(13, 'tucson', 'Hyundai Tucson', 'SUV', [v('gas', 'Gas', 'gas', 0.428, 0.47), v('hybrid', 'Hybrid', 'hybrid', 0.482)]),
  m(14, 'explorer', 'Ford Explorer', 'SUV', [v('gas', 'Gas', 'gas', 0.483, 0.57), v('hybrid', 'Hybrid', 'hybrid', 0.541)]),
  m(15, 'rogue', 'Nissan Rogue', 'SUV', [v('gas', 'Gas', 'gas', 0.432, 0.5)]),
  m(16, 'grandcherokee', 'Jeep Grand Cherokee', 'SUV', [v('gas', 'Gas', 'gas', 0.515, 0.54), v('phev', '4xe (plug-in)', 'phev', 0.572)]),
  m(17, 'trax', 'Chevrolet Trax', 'SUV', [v('gas', 'Gas', 'gas', 0.447, 0.52)]),
  m(18, 'crosstrek', 'Subaru Crosstrek', 'SUV', [v('gas', 'Gas', 'gas', 0.281, 0.34), v('phev', 'Plug-in hybrid', 'phev', 0.338)]),
  m(19, 'sportage', 'Kia Sportage', 'SUV', [v('gas', 'Gas', 'gas', 0.441, 0.5), v('hybrid', 'Hybrid', 'hybrid', 0.482)]),
  m(20, 'forester', 'Subaru Forester', 'SUV', [v('gas', 'Gas', 'gas', 0.327, 0.35), v('hybrid', 'Hybrid', 'hybrid', 0.384)]),
  m(21, 'model3', 'Tesla Model 3', 'EV', [v('ev', 'Electric', 'ev', 0.519, 0.61)]),
  m(22, 'wrangler', 'Jeep Wrangler', 'SUV', [v('gas', 'Gas', 'gas', 0.345, 0.29), v('phev', '4xe (plug-in)', 'phev', 0.402, 0.59)]),
  m(24, 'outback', 'Subaru Outback', 'SUV', [v('gas', 'Gas', 'gas', 0.395, 0.43)]),
  m(25, 'maverick', 'Ford Maverick', 'Pickup', [v('gas', 'Gas', 'gas', 0.309, 0.39), v('hybrid', 'Hybrid', 'hybrid', 0.366)]),
  m(30, 'accord', 'Honda Accord', 'Sedan', [v('gas', 'Gas', 'gas', 0.317, 0.36), v('hybrid', 'Hybrid', 'hybrid', 0.38)]),
  m(31, 'highlander', 'Toyota Highlander', 'SUV', [v('gas', 'Gas', 'gas', 0.36, 0.4), v('hybrid', 'Hybrid', 'hybrid', 0.338)]),
];

export const AVERAGE_VEHICLE: VehicleModel = {
  id: 'average', name: 'Average vehicle', body: 'SUV', rank: 0,
  variants: [v('gas', 'All vehicles', 'gas', 0.418, undefined, 'iSeeCars 2026 study average for 5-year-old cars.')],
};

export const modelById = (id: string): VehicleModel => VEHICLES.find((x) => x.id === id) ?? AVERAGE_VEHICLE;
export const variantOf = (model: VehicleModel, variantId?: string | null): Variant => model.variants.find((x) => x.id === variantId) ?? model.variants[0]!;

/** Mean of available sources, with min/max as the uncertainty band. */
export function depRange(model: VehicleModel, variantId?: string | null): DepRange {
  const variant = variantOf(model, variantId);
  const parts: DepRange['parts'] = [];
  if (variant.iseecars != null) parts.push({ source: 'iSeeCars', value: variant.iseecars });
  if (variant.caredge != null) parts.push({ source: 'CarEdge', value: variant.caredge });
  const vals = parts.map((p) => p.value);
  return { low: Math.min(...vals), high: Math.max(...vals), mid: vals.reduce((a, b) => a + b, 0) / vals.length, parts };
}

export const KIND_LABEL: Record<Kind, string> = { gas: 'Gas', hybrid: 'Hybrid', phev: 'Plug-in', ev: 'Electric' };
