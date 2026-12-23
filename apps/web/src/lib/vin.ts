/** Free NHTSA vPIC VIN decoder. No key, and it sends CORS headers so the browser can call it directly. */
export interface VinDecoded {
  vin: string;
  year: number | null;
  make: string;
  model: string;
  trim: string;
  electrification: string;
  fuelPrimary: string;
  fuelSecondary: string;
  bodyClass: string;
  /** Present when NHTSA flags a problem but still returned data (e.g. bad check digit). */
  warning?: string;
}

export const isVinShape = (v: string) => /^[A-HJ-NPR-Z0-9]{17}$/i.test(v.trim());

export async function decodeVin(vin: string, signal?: AbortSignal): Promise<VinDecoded> {
  const clean = vin.trim().toUpperCase();
  if (!isVinShape(clean)) throw new Error('A VIN is 17 letters and digits (no I, O or Q).');
  let res: Response;
  try {
    res = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${clean}?format=json`, { signal });
  } catch {
    throw new Error("Couldn't reach NHTSA's VIN service. You can pick the car manually instead.");
  }
  if (!res.ok) throw new Error(`NHTSA's VIN service returned an error (${res.status}). You can pick the car manually instead.`);
  const body = (await res.json()) as { Results?: Record<string, string>[] };
  const r = body.Results?.[0];
  if (!r || !r.Make) throw new Error("NHTSA couldn't decode that VIN. Check it for typos, or pick the car manually.");
  const year = Number(r.ModelYear);
  const checkDigitBad = /check digit/i.test(r.ErrorText ?? '');
  return {
    vin: clean,
    year: Number.isFinite(year) && year > 1980 ? year : null,
    make: r.Make,
    model: r.Model ?? '',
    trim: r.Trim ?? '',
    electrification: r.ElectrificationLevel ?? '',
    fuelPrimary: r.FuelTypePrimary ?? '',
    fuelSecondary: r.FuelTypeSecondary ?? '',
    bodyClass: r.BodyClass ?? '',
    warning: checkDigitBad ? "This VIN's check digit doesn't validate, so it may have a typo. Double-check it against the listing." : undefined,
  };
}
