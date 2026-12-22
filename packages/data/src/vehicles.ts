/**
 * Top-selling US models and their depreciation.
 *
 * Sales rank: KBB / Automotive News (Jan 2026) for calendar 2025. KBB and Carscoops
 * disagree on some unit counts (e.g. Equinox, F-Series), and neither publishes 2023
 * figures, so only rank order is used. Ford Transit (commercial van) is omitted.
 *
 * dep5 = share of the new price lost after 5 years:
 *  - 'iseecars-2026': iSeeCars study of ~950,000 five-year-old cars sold Mar 2025 - Feb 2026
 *  - 'iseecars-2025': iSeeCars 2025 study as reported by Carscoops (older; used when 2026 has no figure)
 *  - 'segment': NOT model data. The model is absent from those studies, so we use the segment
 *    average from the 2026 study (small SUV 41.7%, midsize SUV 47.0%, trucks 34.2%, overall 41.8%).
 * Treat all figures as estimates; used-market depreciation varies by trim, region and year.
 */
export type DepSource = 'iseecars-2026' | 'iseecars-2025' | 'segment';
export type BodyType = 'Pickup' | 'SUV' | 'Sedan' | 'EV';

export interface VehicleModel {
  id: string;
  name: string;
  body: BodyType;
  /** 2025 US sales rank (KBB). */
  rank: number;
  dep5: number;
  source: DepSource;
}

export const DEP_STUDY_NOTE =
  'iSeeCars 5-year depreciation studies (2026: 950k cars sold Mar 2025 - Feb 2026). Segment averages fill gaps and are marked as estimates.';

export const AVERAGE_VEHICLE: VehicleModel = { id: 'average', name: 'Average vehicle', body: 'SUV', rank: 0, dep5: 0.418, source: 'iseecars-2026' };

const m = (rank: number, id: string, name: string, body: BodyType, dep5: number, source: DepSource): VehicleModel => ({ rank, id, name, body, dep5, source });

export const VEHICLES: VehicleModel[] = [
  m(1, 'f150', 'Ford F-150', 'Pickup', 0.379, 'iseecars-2026'),
  m(2, 'silverado', 'Chevrolet Silverado 1500', 'Pickup', 0.397, 'iseecars-2026'),
  m(3, 'rav4', 'Toyota RAV4', 'SUV', 0.252, 'iseecars-2026'),
  m(4, 'crv', 'Honda CR-V', 'SUV', 0.289, 'iseecars-2026'),
  m(5, 'ram1500', 'Ram 1500', 'Pickup', 0.378, 'iseecars-2026'),
  m(6, 'sierra', 'GMC Sierra 1500', 'Pickup', 0.387, 'iseecars-2026'),
  m(7, 'equinox', 'Chevrolet Equinox', 'SUV', 0.417, 'segment'),
  m(8, 'modely', 'Tesla Model Y', 'EV', 0.578, 'iseecars-2026'),
  m(9, 'camry', 'Toyota Camry', 'Sedan', 0.355, 'iseecars-2025'),
  m(10, 'tacoma', 'Toyota Tacoma', 'Pickup', 0.199, 'iseecars-2026'),
  m(11, 'corolla', 'Toyota Corolla', 'Sedan', 0.276, 'iseecars-2026'),
  m(12, 'civic', 'Honda Civic', 'Sedan', 0.229, 'iseecars-2026'),
  m(13, 'tucson', 'Hyundai Tucson', 'SUV', 0.417, 'segment'),
  m(14, 'explorer', 'Ford Explorer', 'SUV', 0.47, 'segment'),
  m(15, 'rogue', 'Nissan Rogue', 'SUV', 0.417, 'segment'),
  m(16, 'grandcherokee', 'Jeep Grand Cherokee', 'SUV', 0.47, 'segment'),
  m(17, 'trax', 'Chevrolet Trax', 'SUV', 0.417, 'segment'),
  m(18, 'crosstrek', 'Subaru Crosstrek', 'SUV', 0.291, 'iseecars-2026'),
  m(19, 'sportage', 'Kia Sportage', 'SUV', 0.417, 'segment'),
  m(20, 'forester', 'Subaru Forester', 'SUV', 0.326, 'iseecars-2026'),
  m(21, 'model3', 'Tesla Model 3', 'EV', 0.546, 'iseecars-2026'),
  m(22, 'wrangler', 'Jeep Wrangler', 'SUV', 0.324, 'iseecars-2026'),
  m(24, 'outback', 'Subaru Outback', 'SUV', 0.417, 'segment'),
  m(25, 'maverick', 'Ford Maverick', 'Pickup', 0.342, 'segment'),
  m(30, 'accord', 'Honda Accord', 'Sedan', 0.305, 'iseecars-2026'),
  m(31, 'highlander', 'Toyota Highlander', 'SUV', 0.36, 'iseecars-2026'),
];

export const modelById = (id: string): VehicleModel => VEHICLES.find((v) => v.id === id) ?? AVERAGE_VEHICLE;

export const SOURCE_LABEL: Record<DepSource, string> = {
  'iseecars-2026': 'iSeeCars 2026',
  'iseecars-2025': 'iSeeCars 2025',
  segment: 'Segment estimate',
};
