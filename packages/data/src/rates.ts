export type CreditTier = 'superprime' | 'prime' | 'nearprime' | 'subprime' | 'deepsubprime';

export interface CreditTierInfo {
  id: CreditTier;
  label: string;
  scores: string;
  /** Typical APR (decimal) for new / used. Estimates, not quotes. */
  newApr: number;
  usedApr: number;
}

export const RATES_AS_OF = 'late 2025 averages (approximate)';

export const CREDIT_TIERS: CreditTierInfo[] = [
  { id: 'superprime', label: 'Super prime', scores: '781+', newApr: 0.0525, usedApr: 0.0735 },
  { id: 'prime', label: 'Prime', scores: '661-780', newApr: 0.068, usedApr: 0.097 },
  { id: 'nearprime', label: 'Near prime', scores: '601-660', newApr: 0.096, usedApr: 0.142 },
  { id: 'subprime', label: 'Subprime', scores: '501-600', newApr: 0.132, usedApr: 0.189 },
  { id: 'deepsubprime', label: 'Deep subprime', scores: '300-500', newApr: 0.158, usedApr: 0.216 },
];

export const tierById = (id: CreditTier): CreditTierInfo => CREDIT_TIERS.find((t) => t.id === id)!;
