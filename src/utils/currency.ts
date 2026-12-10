import type { CurrencyCode, CurrencyConfig, Destination } from '../types/travel';

export function formatMoney(amountUSD: number, currency: CurrencyConfig): string {
  const converted = Math.round(amountUSD * currency.rateFromUSD);
  const locale = currency.code === 'INR' ? 'en-IN' : 'en-US';
  return `${currency.symbol}${converted.toLocaleString(locale)}`;
}

/**
 * Adjust baseline flight estimate realistically when the traveler's chosen currency
 * indicates a domestic or intra-regional trip (e.g. INR traveler visiting Jaipur/Manali).
 */
export function getEffectiveFlightEstimate(
  dest: Destination,
  currencyCode: CurrencyCode
): number {
  const country = dest.country.toLowerCase();
  if (currencyCode === 'INR' && country.includes('india')) {
    return 95; // ~₹8,000-₹9,000 domestic roundtrip flight/rail in India
  }
  if (currencyCode === 'JPY' && country.includes('japan')) {
    return 150; // Domestic Shinkansen / regional flight in Japan
  }
  if (currencyCode === 'USD' && (country === 'usa' || country === 'canada')) {
    return Math.min(dest.flightEstimate, 290);
  }
  if (currencyCode === 'EUR' && dest.region === 'Europe') {
    return Math.min(dest.flightEstimate, 180); // Intra-Europe low-cost flight / rail
  }
  if (currencyCode === 'GBP' && dest.region === 'Europe') {
    return Math.min(dest.flightEstimate, 175);
  }
  return dest.flightEstimate;
}

/**
 * Exact sum of daily Stay + Meals + Transit so daily total matches Budget breakdown 1:1.
 */
export function getDestinationDailyCost(dest: Destination): number {
  return (
    dest.realExpenses.stayPerNight +
    dest.realExpenses.mealsPerDay +
    dest.realExpenses.transitPerDay
  );
}

export function estimateDestinationTripTotal(
  dest: Destination,
  days: number,
  currencyCode: CurrencyCode,
  includeFlight: boolean
): number {
  const flight = includeFlight
    ? getEffectiveFlightEstimate(dest, currencyCode)
    : 0;
  const activities = dest.mustDo.reduce((sum, sp) => sum + (sp.cost ?? 0), 0);
  return flight + getDestinationDailyCost(dest) * days + activities;
}
