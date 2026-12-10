import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Wand2, Users, CheckCircle2, ArrowRight, Globe2 } from 'lucide-react';
import type {
  CurrencyCode,
  CurrencyConfig,
  Destination,
  TripSuggestion,
} from '../types/travel';
import { CURATED_SUGGESTIONS } from '../data/travelData';
import {
  buildRealGlobalDestination,
  searchGlobalCities,
} from '../services/liveTravelService';
import { DestinationPhoto } from './DestinationPhoto';
import {
  estimateDestinationTripTotal,
  formatMoney,
  getEffectiveFlightEstimate,
} from '../utils/currency';

interface PromptSuggesterProps {
  destinations: Destination[];
  targetBudgetPerPerson: number;
  currency: CurrencyConfig;
  currencies: CurrencyConfig[];
  fxRates: Partial<Record<CurrencyCode, number>>;
  includeFlight: boolean;
  onApplySuggestion: (suggestion: TripSuggestion, dest: Destination) => void;
  onNextStep: () => void;
}

type CrewType = 'Solo' | 'Couple' | 'Friends' | 'Family';

const PROMPT_EXAMPLES = [
  '4 days in Prague under $900',
  '3 days in Manali under ₹25,000',
  'Budget tropical surf & waterfalls with friends',
  'Snowy mountains, cozy chalet & trains',
];

const NON_CITY_WORDS = new Set([
  'a', 'an', 'the', 'day', 'days', 'week', 'weeks', 'weekend', 'trip', 'vacation',
  'holiday', 'travel', 'getaway', 'tour', 'budget', 'cheap', 'cheapest', 'affordable',
  'under', 'below', 'around', 'with', 'friends', 'family', 'couple', 'solo', 'for',
  'foodie', 'food', 'culture', 'adventure', 'beach', 'nature', 'cozy', 'romance',
  'romantic', 'snowy', 'mountains', 'mountain', 'chalet', 'trains', 'train',
  'tropical', 'surf', 'waterfalls', 'waterfall', 'northern', 'lights', 'hot',
  'springs', 'spring', 'city', 'anywhere', 'somewhere', 'warm', 'cold',
]);

function parseBudgetFromPrompt(
  prompt: string,
  activeCurrency: CurrencyConfig,
  currencies: CurrencyConfig[]
): { budgetUSD: number | null; explicitCurrency: CurrencyCode | null } {
  // Strip day/week expressions so "10 days" is not confused with a budget
  const withoutDurations = prompt.replace(/\b\d+\s*(?:days?|weeks?|d)\b/gi, ' ');

  // Match optional symbol + number (with optional commas / k suffix) + optional code/unit
  const match = withoutDurations.match(
    /(?:([$₹€£¥])\s*)?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k)?\s*(usd|inr|rs\.?|rupees?|eur|euros?|gbp|pounds?|jpy|yen)?/i
  );
  if (!match) {
    return { budgetUSD: null, explicitCurrency: null };
  }

  const symbol = match[1] || '';
  const rawNum = parseFloat((match[2] || '0').replace(/,/g, ''));
  if (!Number.isFinite(rawNum) || rawNum <= 0) {
    return { budgetUSD: null, explicitCurrency: null };
  }
  const hasK = Boolean(match[3]);
  const amount = hasK ? rawNum * 1000 : rawNum;

  // Ignore stray tiny numbers unless they came with a currency sign or 'k'
  if (!symbol && !match[4] && !hasK && amount < 50) {
    return { budgetUSD: null, explicitCurrency: null };
  }

  const unit = (match[4] || '').toLowerCase();
  let explicitCurrency: CurrencyCode | null = null;
  if (symbol === '$' || unit === 'usd') explicitCurrency = 'USD';
  else if (symbol === '₹' || unit.startsWith('in') || unit.startsWith('rs') || unit.startsWith('rupee')) explicitCurrency = 'INR';
  else if (symbol === '€' || unit.startsWith('eur')) explicitCurrency = 'EUR';
  else if (symbol === '£' || unit.startsWith('gbp') || unit.startsWith('pound')) explicitCurrency = 'GBP';
  else if (symbol === '¥' || unit === 'jpy' || unit === 'yen') explicitCurrency = 'JPY';

  const sourceCode = explicitCurrency ?? activeCurrency.code;
  const sourceCfg =
    currencies.find((c) => c.code === sourceCode) || activeCurrency;

  return {
    budgetUSD: Math.max(40, amount / Math.max(0.01, sourceCfg.rateFromUSD)),
    explicitCurrency,
  };
}

function extractCandidateCityPhrase(prompt: string): string | null {
  const prepMatch = prompt.match(
    /(?:in|to|visit|visiting|explore)\s+([a-zA-Z\u00C0-\u024F][a-zA-Z\u00C0-\u024F\s-]{1,28}?)(?=\s+(?:under|below|around|for|with|budget|on|in|by|\$|₹|€|£|¥|\d)|[,.!?]|$)/i
  );
  if (prepMatch?.[1]) {
    const tokens = prepMatch[1]
      .trim()
      .split(/\s+/)
      .filter((w) => !NON_CITY_WORDS.has(w.toLowerCase()));
    if (tokens.length > 0) {
      return tokens.slice(0, 3).join(' ');
    }
  }

  // Fallback: look for capitalized proper-noun phrase (e.g. "Prague 4 days" or "Rio de Janeiro")
  const words = prompt
    .replace(/[$₹€£¥]\s*[\d,]+k?/gi, ' ')
    .replace(/\b\d+\s*(?:days?|weeks?|d)\b/gi, ' ')
    .split(/[\s,!?]+/)
    .filter(Boolean);

  const properRun: string[] = [];
  for (const w of words) {
    const clean = w.replace(/[^a-zA-Z\u00C0-\u024F-]/g, '');
    if (
      clean.length >= 2 &&
      !NON_CITY_WORDS.has(clean.toLowerCase()) &&
      /^[A-Z\u00C0-\u017F]/.test(clean)
    ) {
      properRun.push(clean);
      if (properRun.length >= 3) break;
    } else if (properRun.length > 0) {
      break;
    }
  }
  if (properRun.length > 0) {
    return properRun.join(' ');
  }
  return null;
}

const KEYWORD_MAP: Record<string, string[]> = {
  kyoto: ['kyoto', 'torii', 'kiyomizu', 'matcha', 'temple', 'shrine'],
  tokyo: ['tokyo', 'japan', 'shibuya', 'teamlab', 'ramen', 'sushi', 'neon'],
  seoul: ['seoul', 'korea', 'hanbok', 'palace', 'k-bbq', 'myeongdong'],
  bali: ['bali', 'ubud', 'surf', 'tropical', 'cheap', 'budget', 'waterfall', 'friends'],
  bangkok: ['bangkok', 'thailand', 'grand palace', 'street food', 'canal'],
  jaipur: ['jaipur', 'india', 'amber fort', 'hawa mahal', 'palace', 'pink city'],
  dubai: ['dubai', 'uae', 'burj khalifa', 'desert', 'safari', 'luxury'],
  marrakech: ['morocco', 'marrakech', 'desert', 'camel', 'souk', 'spice'],
  capetown: ['cape town', 'south africa', 'table mountain', 'penguin', 'safari'],
  paris: ['paris', 'france', 'eiffel', 'louvre', 'croissant', 'seine', 'romance'],
  london: ['london', 'uk', 'england', 'london eye', 'museum', 'thames'],
  santorini: ['greece', 'santorini', 'blue', 'island', 'sunset', 'sea'],
  amalfi: ['italy', 'amalfi', 'positano', 'lemon', 'gelato', 'pasta', 'coast'],
  zermatt: ['swiss', 'switzerland', 'zermatt', 'matterhorn', 'snow', 'train', 'fondue', 'cozy'],
  reykjavik: ['iceland', 'reykjavik', 'aurora', 'northern lights', 'hot spring', 'lagoon'],
  nyc: ['new york', 'nyc', 'manhattan', 'empire state', 'broadway', 'usa', 'pizza'],
  banff: ['banff', 'canada', 'lake louise', 'moraine', 'rockies', 'gondola'],
  cusco: ['peru', 'cusco', 'machu', 'alpaca', 'hike', 'trek', 'rainbow'],
  rio: ['rio', 'brazil', 'christ', 'sugarloaf', 'copacabana', 'ipanema'],
  queenstown: ['queenstown', 'new zealand', 'luge', 'milford', 'fjord'],
  sydney: ['sydney', 'australia', 'opera house', 'bondi', 'harbour'],
};

function buildSuggestionForDest(
  prompt: string,
  crew: CrewType,
  dest: Destination,
  days: number,
  parsedBudgetUSD: number | null,
  currency: CurrencyConfig,
  includeFlight: boolean
): TripSuggestion {
  const travelersMap: Record<CrewType, number> = {
    Solo: 1,
    Couple: 2,
    Friends: 4,
    Family: 4,
  };
  const travelers = travelersMap[crew];
  const realEstimateUSD = estimateDestinationTripTotal(
    dest,
    days,
    currency.code,
    includeFlight
  );
  const flightUSD = includeFlight
    ? getEffectiveFlightEstimate(dest, currency.code)
    : 0;
  const activitiesUSD = dest.mustDo.reduce((s, sp) => s + (sp.cost ?? 0), 0);
  const targetBudget = parsedBudgetUSD ?? realEstimateUSD;
  const fits = realEstimateUSD <= targetBudget;

  return {
    id: `genie-${dest.id}-${Date.now()}`,
    promptTitle: prompt.trim() || `${days}-Day ${dest.name} Trip`,
    badge: dest.isLiveResult ? `🌍 Live World Match` : `${crew} Match ✨`,
    destinationId: dest.id,
    days,
    travelers,
    targetBudget,
    vibeSummary: dest.tagline,
    whyItFits: fits
      ? `Real estimate (~${formatMoney(realEstimateUSD, currency)}/pp) fits within your ${formatMoney(
          targetBudget,
          currency
        )} goal for ${days} days!`
      : `Real ${days}-day estimate is ~${formatMoney(realEstimateUSD, currency)}/pp vs ${formatMoney(
          targetBudget,
          currency
        )} goal.`,
    hiddenGems: dest.mustDo.slice(0, 3).map((m) => `${m.emoji} ${m.title}`),
    sampleBudget: {
      flights: flightUSD,
      accommodation: dest.realExpenses.stayPerNight * days,
      food: dest.realExpenses.mealsPerDay * days,
      activities: activitiesUSD,
      shoppingBuffer: dest.realExpenses.transitPerDay * days,
    },
  };
}

function analyzeCuratedPrompt(
  prompt: string,
  crew: CrewType,
  destinations: Destination[],
  currency: CurrencyConfig,
  currencies: CurrencyConfig[],
  includeFlight: boolean
): {
  suggestion: TripSuggestion;
  matchedDest: Destination;
  hasStrongCuratedCityHit: boolean;
  parsedDays: number | null;
  parsedBudgetUSD: number | null;
} {
  const lower = prompt.toLowerCase();
  const dayMatch = lower.match(/(\d+)\s*(day|days|d)\b/);
  const parsedDays = dayMatch
    ? Math.min(14, Math.max(2, parseInt(dayMatch[1], 10)))
    : null;

  const { budgetUSD: parsedBudgetUSD } = parseBudgetFromPrompt(
    prompt,
    currency,
    currencies
  );

  let bestDest = destinations[0];
  let bestScore = -1;
  let hasStrongCuratedCityHit = false;

  for (const dest of destinations) {
    let score = 0;
    let cityHit = false;
    const nameLower = dest.name.toLowerCase();
    const countryLower = dest.country.toLowerCase();

    if (lower.includes(nameLower) || lower.includes(countryLower)) {
      score += 8;
      cityHit = true;
    }

    const keys = KEYWORD_MAP[dest.id] || [];
    for (const kw of keys) {
      if (lower.includes(kw)) {
        score += 3;
        if (kw === nameLower || kw === countryLower) cityHit = true;
      }
    }

    for (const vibe of dest.vibes) {
      if (lower.includes(vibe.toLowerCase())) score += 2;
    }

    const checkDays = parsedDays ?? dest.recommendedDays;
    const estTotal = estimateDestinationTripTotal(
      dest,
      checkDays,
      currency.code,
      includeFlight
    );

    if (parsedBudgetUSD !== null) {
      if (estTotal <= parsedBudgetUSD) score += 4;
      else score -= 1;
    } else if (lower.includes('cheap') || lower.includes('budget')) {
      score += dest.dailyCostEstimate < 110 ? 3 : 0;
    }

    if (crew === 'Couple' && dest.vibes.includes('Romance')) score += 2;
    if (crew === 'Friends' && dest.vibes.includes('Adventure')) score += 2;

    if (score > bestScore) {
      bestScore = score;
      bestDest = dest;
      hasStrongCuratedCityHit = cityHit;
    }
  }

  const days = parsedDays ?? bestDest.recommendedDays;
  const suggestion = buildSuggestionForDest(
    prompt,
    crew,
    bestDest,
    days,
    parsedBudgetUSD,
    currency,
    includeFlight
  );

  return {
    suggestion,
    matchedDest: bestDest,
    hasStrongCuratedCityHit,
    parsedDays,
    parsedBudgetUSD,
  };
}

export const PromptSuggester: React.FC<PromptSuggesterProps> = ({
  destinations,
  targetBudgetPerPerson,
  currency,
  currencies,
  fxRates,
  includeFlight,
  onApplySuggestion,
  onNextStep,
}) => {
  const [prompt, setPrompt] = useState(PROMPT_EXAMPLES[2]);
  const [crew, setCrew] = useState<CrewType>('Couple');
  const [isThinking, setIsThinking] = useState(false);
  const [lookupStatus, setLookupStatus] = useState<string | null>(null);
  const [liveDestCache, setLiveDestCache] = useState<Destination[]>([]);

  const allKnownDestinations = useMemo(
    () => [...liveDestCache, ...destinations],
    [liveDestCache, destinations]
  );

  const [result, setResult] = useState<TripSuggestion>(
    () =>
      analyzeCuratedPrompt(
        PROMPT_EXAMPLES[2],
        'Couple',
        destinations,
        currency,
        currencies,
        includeFlight
      ).suggestion
  );
  const [appliedId, setAppliedId] = useState<string | null>(null);

  const handleFindTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawPrompt = prompt.trim();
    if (!rawPrompt) return;

    setIsThinking(true);
    setLookupStatus(null);

    const curatedCheck = analyzeCuratedPrompt(
      rawPrompt,
      crew,
      allKnownDestinations,
      currency,
      currencies,
      includeFlight
    );

    // If no curated city matched directly, check if user typed a city anywhere in the world!
    const candidateCity = !curatedCheck.hasStrongCuratedCityHit
      ? extractCandidateCityPhrase(rawPrompt)
      : null;

    if (candidateCity) {
      const alreadyLoaded = allKnownDestinations.find(
        (d) => d.name.toLowerCase() === candidateCity.toLowerCase()
      );
      if (alreadyLoaded) {
        const days = curatedCheck.parsedDays ?? alreadyLoaded.recommendedDays;
        setResult(
          buildSuggestionForDest(
            rawPrompt,
            crew,
            alreadyLoaded,
            days,
            curatedCheck.parsedBudgetUSD,
            currency,
            includeFlight
          )
        );
        setIsThinking(false);
        return;
      }

      try {
        setLookupStatus(`Searching worldwide data for "${candidateCity}"...`);
        const hits = await searchGlobalCities(candidateCity);
        if (hits.length > 0) {
          const liveDest = await buildRealGlobalDestination(hits[0], fxRates);
          setLiveDestCache((prev) => [
            liveDest,
            ...prev.filter((p) => p.id !== liveDest.id),
          ]);
          const days = curatedCheck.parsedDays ?? liveDest.recommendedDays;
          setResult(
            buildSuggestionForDest(
              rawPrompt,
              crew,
              liveDest,
              days,
              curatedCheck.parsedBudgetUSD,
              currency,
              includeFlight
            )
          );
          setIsThinking(false);
          setLookupStatus(null);
          return;
        }
      } catch {
        // Gracefully fall back to curated best match below
      }
    }

    setResult(curatedCheck.suggestion);
    setLookupStatus(null);
    setIsThinking(false);
  };

  const handleApply = (sug: TripSuggestion) => {
    const dest =
      allKnownDestinations.find((d) => d.id === sug.destinationId) ||
      destinations[0];
    onApplySuggestion(sug, dest);
    setAppliedId(sug.id);
    setTimeout(() => setAppliedId(null), 1800);
  };

  const matchedDest =
    allKnownDestinations.find((d) => d.id === result.destinationId) ||
    destinations[0];

  return (
    <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Smart Trip Suggestions
        </h2>
        <p className="text-sm font-semibold text-slate-600">
          Type any city worldwide with your days & budget (uses live weather, Wikivoyage & your active {currency.code} currency), or pick a curated idea below.
        </p>
      </div>

      {/* Simple Prompt Matcher Box */}
      <div className="cartoon-card rounded-[2rem] bg-gradient-to-br from-violet-100 via-sky-50 to-amber-50 p-5 sm:p-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <form onSubmit={handleFindTrip} className="lg:col-span-7 space-y-4">
            <div>
              <label
                htmlFor="trip-prompt-input"
                className="font-display text-lg font-bold text-slate-900 block mb-2"
              >
                ✨ What kind of trip are you dreaming of?
              </label>
              <input
                id="trip-prompt-input"
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={`e.g., 4 days in Prague under ${currency.symbol}900 or Manali under ₹25,000`}
                className="cartoon-input w-full rounded-2xl px-4 py-3 text-sm sm:text-base font-bold text-slate-900"
              />
            </div>

            {/* Quick Idea Chips */}
            <div className="flex flex-wrap gap-2">
              {PROMPT_EXAMPLES.map((ex) => (
                <button
                  type="button"
                  key={ex}
                  onClick={() => setPrompt(ex)}
                  className="cartoon-pill bg-white hover:bg-yellow-200 px-3 py-1 rounded-full text-xs font-bold text-slate-800 cursor-pointer"
                >
                  {ex}
                </button>
              ))}
            </div>

            {/* Simple Crew Row + Submit */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-extrabold uppercase text-slate-600 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> Who’s going:
                </span>
                {(['Solo', 'Couple', 'Friends', 'Family'] as CrewType[]).map(
                  (c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setCrew(c)}
                      className={`px-3 py-1 rounded-xl text-xs font-extrabold border-2 border-slate-900 cursor-pointer ${
                        crew === c
                          ? 'bg-sky-300'
                          : 'bg-white hover:bg-slate-100'
                      }`}
                    >
                      {c}
                    </button>
                  )
                )}
              </div>

              <button
                type="submit"
                disabled={isThinking}
                className="cartoon-btn w-full sm:w-auto justify-center bg-yellow-300 hover:bg-yellow-400 px-6 py-2.5 rounded-2xl font-display text-base font-bold text-slate-900 flex items-center gap-2"
              >
                <Wand2 className={`w-4 h-4 ${isThinking ? 'animate-spin' : ''}`} />
                {isThinking ? 'Searching Live Data...' : 'Find My Trip'}
              </button>
            </div>
          </form>

          {/* Clean Match Result Card */}
          <div className="lg:col-span-5">
            <AnimatePresence mode="wait">
              {isThinking ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="cartoon-card-sm rounded-3xl bg-white h-72 flex flex-col items-center justify-center p-6 text-center"
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                    className="text-5xl mb-3"
                  >
                    🧭
                  </motion.div>
                  <div className="font-display text-xl font-bold">
                    {lookupStatus || 'Matching your best trip...'}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={result.id}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="cartoon-card-sm rounded-3xl bg-white overflow-hidden"
                >
                  <div className="relative h-40 border-b-2 border-slate-900 bg-sky-100">
                    <DestinationPhoto destination={matchedDest} />
                    <span className="absolute top-3 left-3 cartoon-pill bg-yellow-300 px-3 py-0.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1">
                      {matchedDest.isLiveResult && <Globe2 className="w-3 h-3" />}
                      {result.badge}
                    </span>
                  </div>

                  <div className="p-4 space-y-3">
                    <div>
                      <h3 className="font-display text-xl font-bold text-slate-900">
                        {matchedDest.name}, {matchedDest.country}
                      </h3>
                      <p className="text-xs font-bold text-slate-600">
                        {result.whyItFits}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs font-extrabold">
                      <span className="bg-sky-100 border-2 border-slate-900 rounded-xl px-2.5 py-1">
                        🗓️ {result.days} Days
                      </span>
                      <span className="bg-emerald-100 border-2 border-slate-900 rounded-xl px-2.5 py-1">
                        🎯 Goal {formatMoney(result.targetBudget, currency)}/pp
                      </span>
                    </div>

                    <button
                      onClick={() => handleApply(result)}
                      className={`cartoon-btn w-full py-2.5 rounded-2xl font-display font-bold text-sm flex items-center justify-center gap-2 ${
                        appliedId === result.id
                          ? 'bg-emerald-300'
                          : 'bg-sky-300 hover:bg-sky-400'
                      }`}
                    >
                      {appliedId === result.id ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" /> Trip Applied!
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" /> Use This Trip Plan
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Ready-Made Suggestions Grid with Real Photos */}
      <div>
        <h3 className="font-display text-xl font-bold text-slate-900 mb-4">
          🌟 Ready-Made Trip Ideas
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CURATED_SUGGESTIONS.map((sug) => {
            const dest =
              destinations.find((d) => d.id === sug.destinationId) ||
              destinations[0];
            const isApplied = appliedId === sug.id;
            return (
              <motion.div
                key={sug.id}
                whileHover={{ y: -4 }}
                className="cartoon-card-sm rounded-3xl bg-white overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-32 border-b-2 border-slate-900 bg-sky-100">
                    <DestinationPhoto destination={dest} />
                    <span className="absolute top-2.5 left-2.5 cartoon-pill bg-amber-200 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold">
                      {sug.badge}
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h4 className="font-display text-base font-bold text-slate-900 leading-snug">
                      {sug.promptTitle}
                    </h4>
                    <p className="text-xs font-extrabold text-sky-700">
                      📍 {dest.name} · {sug.days} Days
                    </p>
                    <p className="text-xs font-semibold text-slate-600 line-clamp-2">
                      {sug.whyItFits}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 flex items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="text-xs font-black text-slate-900">
                      {formatMoney(sug.targetBudget, currency)}/pp
                    </span>
                    <span
                      className={`text-[10px] font-extrabold ${
                        sug.targetBudget <= targetBudgetPerPerson
                          ? 'text-emerald-700'
                          : 'text-rose-600'
                      }`}
                    >
                      {sug.targetBudget <= targetBudgetPerPerson
                        ? '✅ Fits your budget'
                        : '⚡ Above goal'}
                    </span>
                  </div>
                  <button
                    onClick={() => handleApply(sug)}
                    className={`cartoon-btn px-3.5 py-1.5 rounded-xl text-xs font-extrabold ${
                      isApplied
                        ? 'bg-emerald-300'
                        : 'bg-yellow-300 hover:bg-yellow-400'
                    }`}
                  >
                    {isApplied ? 'Applied ✓' : 'Use Idea'}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Next Step */}
      <div className="flex justify-end">
        <button
          onClick={onNextStep}
          className="cartoon-btn w-full sm:w-auto justify-center bg-emerald-300 hover:bg-emerald-400 px-6 py-3 rounded-2xl font-display font-bold text-base flex items-center gap-2"
        >
          Next: Plan Your Budget
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
};
