const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const money0 = (cents: number) => usd0.format(cents / 100);
export const money2 = (cents: number) => usd2.format(cents / 100);
export const pct = (decimal: number, digits = 2) => `${(decimal * 100).toFixed(digits)}%`;
export const signed = (cents: number) => `${cents < 0 ? '−' : '+'}${money0(Math.abs(cents))}`;
