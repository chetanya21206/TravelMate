import type { ContinentRegion, RealExpenseBaseline } from '../types/travel';

interface CountryCostEntry {
  stayPerNight: number;
  mealsPerDay: number;
  transitPerDay: number;
  flightEstimate: number;
  currencyLabel: string;
}

/**
 * Real-world mid-range travel expense baselines (USD/person) by ISO-3166 alpha-2 country code.
 */
export const COUNTRY_COST_BASELINES: Record<string, CountryCostEntry> = {
  // South & Southeast Asia
  IN: { stayPerNight: 28, mealsPerDay: 14, transitPerDay: 6, flightEstimate: 640, currencyLabel: 'Indian Rupee (₹)' },
  NP: { stayPerNight: 22, mealsPerDay: 12, transitPerDay: 5, flightEstimate: 720, currencyLabel: 'Nepalese Rupee (रू)' },
  LK: { stayPerNight: 32, mealsPerDay: 15, transitPerDay: 6, flightEstimate: 710, currencyLabel: 'Sri Lankan Rupee (Rs)' },
  TH: { stayPerNight: 36, mealsPerDay: 18, transitPerDay: 6, flightEstimate: 690, currencyLabel: 'Thai Baht (฿)' },
  VN: { stayPerNight: 26, mealsPerDay: 15, transitPerDay: 6, flightEstimate: 700, currencyLabel: 'Vietnamese Dong (₫)' },
  ID: { stayPerNight: 36, mealsPerDay: 18, transitPerDay: 9, flightEstimate: 660, currencyLabel: 'Indonesian Rupiah (Rp)' },
  MY: { stayPerNight: 42, mealsPerDay: 18, transitPerDay: 7, flightEstimate: 690, currencyLabel: 'Malaysian Ringgit (RM)' },
  PH: { stayPerNight: 35, mealsPerDay: 17, transitPerDay: 7, flightEstimate: 720, currencyLabel: 'Philippine Peso (₱)' },
  KH: { stayPerNight: 25, mealsPerDay: 14, transitPerDay: 6, flightEstimate: 730, currencyLabel: 'US Dollar ($) / Riel' },

  // East Asia
  JP: { stayPerNight: 82, mealsPerDay: 38, transitPerDay: 11, flightEstimate: 800, currencyLabel: 'Japanese Yen (¥)' },
  KR: { stayPerNight: 65, mealsPerDay: 34, transitPerDay: 6, flightEstimate: 790, currencyLabel: 'South Korean Won (₩)' },
  SG: { stayPerNight: 115, mealsPerDay: 38, transitPerDay: 9, flightEstimate: 750, currencyLabel: 'Singapore Dollar (S$)' },
  HK: { stayPerNight: 105, mealsPerDay: 36, transitPerDay: 8, flightEstimate: 760, currencyLabel: 'Hong Kong Dollar (HK$)' },
  TW: { stayPerNight: 58, mealsPerDay: 24, transitPerDay: 6, flightEstimate: 770, currencyLabel: 'New Taiwan Dollar (NT$)' },
  CN: { stayPerNight: 52, mealsPerDay: 22, transitPerDay: 7, flightEstimate: 760, currencyLabel: 'Chinese Yuan (¥)' },

  // Middle East & Africa
  AE: { stayPerNight: 95, mealsPerDay: 42, transitPerDay: 9, flightEstimate: 640, currencyLabel: 'UAE Dirham (AED)' },
  QA: { stayPerNight: 92, mealsPerDay: 38, transitPerDay: 8, flightEstimate: 660, currencyLabel: 'Qatari Riyal (QAR)' },
  OM: { stayPerNight: 75, mealsPerDay: 30, transitPerDay: 10, flightEstimate: 670, currencyLabel: 'Omani Rial (OMR)' },
  JO: { stayPerNight: 62, mealsPerDay: 26, transitPerDay: 10, flightEstimate: 690, currencyLabel: 'Jordanian Dinar (JOD)' },
  TR: { stayPerNight: 48, mealsPerDay: 22, transitPerDay: 7, flightEstimate: 610, currencyLabel: 'Turkish Lira (₺)' },
  EG: { stayPerNight: 34, mealsPerDay: 16, transitPerDay: 6, flightEstimate: 640, currencyLabel: 'Egyptian Pound (E£)' },
  MA: { stayPerNight: 46, mealsPerDay: 22, transitPerDay: 6, flightEstimate: 610, currencyLabel: 'Moroccan Dirham (MAD)' },
  ZA: { stayPerNight: 62, mealsPerDay: 28, transitPerDay: 12, flightEstimate: 890, currencyLabel: 'South African Rand (R)' },
  KE: { stayPerNight: 58, mealsPerDay: 24, transitPerDay: 12, flightEstimate: 860, currencyLabel: 'Kenyan Shilling (KES)' },
  TZ: { stayPerNight: 60, mealsPerDay: 24, transitPerDay: 12, flightEstimate: 880, currencyLabel: 'Tanzanian Shilling (TZS)' },

  // Western, Northern & Southern Europe
  FR: { stayPerNight: 112, mealsPerDay: 46, transitPerDay: 9, flightEstimate: 640, currencyLabel: 'Euro (€)' },
  GB: { stayPerNight: 118, mealsPerDay: 45, transitPerDay: 11, flightEstimate: 620, currencyLabel: 'British Pound (£)' },
  IE: { stayPerNight: 115, mealsPerDay: 44, transitPerDay: 10, flightEstimate: 610, currencyLabel: 'Euro (€)' },
  IT: { stayPerNight: 98, mealsPerDay: 40, transitPerDay: 9, flightEstimate: 650, currencyLabel: 'Euro (€)' },
  ES: { stayPerNight: 88, mealsPerDay: 36, transitPerDay: 8, flightEstimate: 630, currencyLabel: 'Euro (€)' },
  PT: { stayPerNight: 74, mealsPerDay: 32, transitPerDay: 7, flightEstimate: 620, currencyLabel: 'Euro (€)' },
  DE: { stayPerNight: 92, mealsPerDay: 38, transitPerDay: 9, flightEstimate: 640, currencyLabel: 'Euro (€)' },
  AT: { stayPerNight: 96, mealsPerDay: 40, transitPerDay: 9, flightEstimate: 650, currencyLabel: 'Euro (€)' },
  NL: { stayPerNight: 116, mealsPerDay: 44, transitPerDay: 10, flightEstimate: 640, currencyLabel: 'Euro (€)' },
  BE: { stayPerNight: 96, mealsPerDay: 40, transitPerDay: 9, flightEstimate: 640, currencyLabel: 'Euro (€)' },
  CH: { stayPerNight: 145, mealsPerDay: 58, transitPerDay: 26, flightEstimate: 720, currencyLabel: 'Swiss Franc (CHF)' },
  GR: { stayPerNight: 86, mealsPerDay: 36, transitPerDay: 7, flightEstimate: 670, currencyLabel: 'Euro (€)' },
  HR: { stayPerNight: 72, mealsPerDay: 32, transitPerDay: 7, flightEstimate: 660, currencyLabel: 'Euro (€)' },
  IS: { stayPerNight: 125, mealsPerDay: 48, transitPerDay: 26, flightEstimate: 590, currencyLabel: 'Icelandic Króna (ISK)' },
  NO: { stayPerNight: 128, mealsPerDay: 52, transitPerDay: 14, flightEstimate: 670, currencyLabel: 'Norwegian Krone (kr)' },
  SE: { stayPerNight: 108, mealsPerDay: 44, transitPerDay: 12, flightEstimate: 660, currencyLabel: 'Swedish Krona (kr)' },
  DK: { stayPerNight: 115, mealsPerDay: 48, transitPerDay: 12, flightEstimate: 660, currencyLabel: 'Danish Krone (kr)' },
  FI: { stayPerNight: 102, mealsPerDay: 42, transitPerDay: 10, flightEstimate: 670, currencyLabel: 'Euro (€)' },

  // Central & Eastern Europe
  CZ: { stayPerNight: 64, mealsPerDay: 28, transitPerDay: 6, flightEstimate: 640, currencyLabel: 'Czech Koruna (Kč)' },
  PL: { stayPerNight: 56, mealsPerDay: 24, transitPerDay: 5, flightEstimate: 630, currencyLabel: 'Polish Złoty (zł)' },
  HU: { stayPerNight: 58, mealsPerDay: 25, transitPerDay: 6, flightEstimate: 640, currencyLabel: 'Hungarian Forint (Ft)' },
  RO: { stayPerNight: 48, mealsPerDay: 22, transitPerDay: 5, flightEstimate: 650, currencyLabel: 'Romanian Leu (RON)' },
  BG: { stayPerNight: 44, mealsPerDay: 20, transitPerDay: 4, flightEstimate: 650, currencyLabel: 'Bulgarian Lev (BGN)' },
  GE: { stayPerNight: 40, mealsPerDay: 18, transitPerDay: 4, flightEstimate: 680, currencyLabel: 'Georgian Lari (₾)' },

  // Americas
  US: { stayPerNight: 138, mealsPerDay: 48, transitPerDay: 10, flightEstimate: 480, currencyLabel: 'US Dollar ($)' },
  CA: { stayPerNight: 115, mealsPerDay: 42, transitPerDay: 12, flightEstimate: 520, currencyLabel: 'Canadian Dollar (CAD $)' },
  MX: { stayPerNight: 58, mealsPerDay: 24, transitPerDay: 7, flightEstimate: 460, currencyLabel: 'Mexican Peso (MXN $)' },
  CR: { stayPerNight: 74, mealsPerDay: 30, transitPerDay: 10, flightEstimate: 540, currencyLabel: 'Costa Rican Colón (₡)' },
  CO: { stayPerNight: 44, mealsPerDay: 20, transitPerDay: 6, flightEstimate: 580, currencyLabel: 'Colombian Peso (COP)' },
  PE: { stayPerNight: 45, mealsPerDay: 24, transitPerDay: 14, flightEstimate: 680, currencyLabel: 'Peruvian Sol (S/)' },
  BR: { stayPerNight: 55, mealsPerDay: 26, transitPerDay: 8, flightEstimate: 720, currencyLabel: 'Brazilian Real (R$)' },
  AR: { stayPerNight: 52, mealsPerDay: 24, transitPerDay: 6, flightEstimate: 780, currencyLabel: 'Argentine Peso ($)' },
  CL: { stayPerNight: 66, mealsPerDay: 30, transitPerDay: 8, flightEstimate: 770, currencyLabel: 'Chilean Peso ($)' },

  // Oceania
  AU: { stayPerNight: 105, mealsPerDay: 44, transitPerDay: 12, flightEstimate: 940, currencyLabel: 'Australian Dollar (AUD $)' },
  NZ: { stayPerNight: 95, mealsPerDay: 40, transitPerDay: 16, flightEstimate: 960, currencyLabel: 'New Zealand Dollar (NZD $)' },
  FJ: { stayPerNight: 88, mealsPerDay: 36, transitPerDay: 12, flightEstimate: 980, currencyLabel: 'Fijian Dollar (FJ$)' },
};

const REGION_FALLBACKS: Record<ContinentRegion, CountryCostEntry> = {
  Asia: { stayPerNight: 46, mealsPerDay: 20, transitPerDay: 7, flightEstimate: 720, currencyLabel: 'Local Asian Currency' },
  Europe: { stayPerNight: 92, mealsPerDay: 38, transitPerDay: 9, flightEstimate: 650, currencyLabel: 'Euro / Local Currency' },
  Americas: { stayPerNight: 85, mealsPerDay: 34, transitPerDay: 9, flightEstimate: 580, currencyLabel: 'USD / Local Currency' },
  'Africa & Middle East': { stayPerNight: 62, mealsPerDay: 26, transitPerDay: 9, flightEstimate: 710, currencyLabel: 'Local Currency' },
  Oceania: { stayPerNight: 98, mealsPerDay: 42, transitPerDay: 14, flightEstimate: 940, currencyLabel: 'AUD / NZD' },
};

export function computeCityExpenseBaseline(params: {
  countryCode?: string;
  region: ContinentRegion;
  population?: number;
  liveStayOverride?: number | null;
  liveMealsOverride?: number | null;
}): {
  realExpenses: RealExpenseBaseline;
  flightEstimate: number;
  dailyCostEstimate: number;
} {
  const code = params.countryCode?.toUpperCase();
  const base =
    (code && COUNTRY_COST_BASELINES[code]) || REGION_FALLBACKS[params.region];

  // City-size multiplier: big metro (>2M) +15%, small town (<150k) -15%
  let tierFactor = 1;
  if (params.population !== undefined) {
    if (params.population >= 2_500_000) tierFactor = 1.18;
    else if (params.population <= 150_000) tierFactor = 0.84;
  }

  const baseStay = Math.round(base.stayPerNight * tierFactor);
  const baseMeals = Math.round(base.mealsPerDay * tierFactor);
  const clampOverride = (override: number | null | undefined, ref: number) => {
    if (override === null || override === undefined) return ref;
    return Math.min(Math.round(ref * 2.1), Math.max(Math.round(ref * 0.45), override));
  };

  const stayPerNight = clampOverride(params.liveStayOverride, baseStay);
  const mealsPerDay = clampOverride(params.liveMealsOverride, baseMeals);
  const transitPerDay = Math.max(3, Math.round(base.transitPerDay * tierFactor));

  const hasLiveOverrides =
    params.liveStayOverride !== null && params.liveStayOverride !== undefined;

  return {
    realExpenses: {
      stayPerNight,
      mealsPerDay,
      transitPerDay,
      localCurrencyNote: `Local Currency: ${base.currencyLabel}`,
      expenseSource: hasLiveOverrides
        ? 'Wikivoyage Local Listings + Country Baseline'
        : code && COUNTRY_COST_BASELINES[code]
        ? 'Country & City-Tier Real Baseline'
        : 'Regional Real Baseline',
    },
    flightEstimate: base.flightEstimate,
    dailyCostEstimate: stayPerNight + mealsPerDay + transitPerDay,
  };
}
