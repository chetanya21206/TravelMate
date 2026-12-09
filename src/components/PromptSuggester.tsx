import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Wand2, Users, CheckCircle2, ArrowRight } from 'lucide-react';
import type {
  CurrencyConfig,
  Destination,
  TripSuggestion,
} from '../types/travel';
import { CURATED_SUGGESTIONS } from '../data/travelData';
import { DestinationPhoto } from './DestinationPhoto';
import { formatMoney } from '../utils/currency';

interface PromptSuggesterProps {
  destinations: Destination[];
  targetBudgetPerPerson: number;
  includeFlightsInBudget: boolean;
  currency: CurrencyConfig;
  onApplySuggestion: (suggestion: TripSuggestion, dest: Destination) => void;
  onNextStep: () => void;
}

type CrewType = 'Solo' | 'Couple' | 'Friends' | 'Family';

const PROMPT_EXAMPLES = [
  '5 days foodie trip in Japan under $1800',
  'Budget tropical surf & waterfalls with friends',
  'Snowy mountains, cozy chalet & trains',
  'Northern lights & hot springs getaway',
];

function analyzeTravelPrompt(
  prompt: string,
  crew: CrewType,
  destinations: Destination[]
): TripSuggestion {
  const lower = prompt.toLowerCase();
  const dayMatch = lower.match(/(\d+)\s*(day|days|d)\b/);
  const parsedDays = dayMatch
    ? Math.min(14, Math.max(2, parseInt(dayMatch[1], 10)))
    : null;

  const budgetMatch = lower.match(/\$?\s*(\d{3,5})/);
  const parsedBudget = budgetMatch ? parseInt(budgetMatch[1], 10) : null;

  const travelersMap: Record<CrewType, number> = {
    Solo: 1,
    Couple: 2,
    Friends: 4,
    Family: 4,
  };
  const travelers = travelersMap[crew];

  const keywordMap: Record<string, string[]> = {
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

  let bestDest = destinations[0];
  let bestScore = -1;

  for (const dest of destinations) {
    let score = 0;
    const keys = keywordMap[dest.id] || [];
    for (const kw of keys) {
      if (lower.includes(kw)) score += 3;
    }
    for (const vibe of dest.vibes) {
      if (lower.includes(vibe.toLowerCase())) score += 2;
    }
    if (lower.includes('cheap') || lower.includes('budget')) {
      score += dest.dailyCostEstimate < 110 ? 3 : 0;
    }
    if (crew === 'Couple' && dest.vibes.includes('Romance')) score += 2;
    if (crew === 'Friends' && dest.vibes.includes('Adventure')) score += 2;

    if (score > bestScore) {
      bestScore = score;
      bestDest = dest;
    }
  }

  const days = parsedDays ?? bestDest.recommendedDays;
  const baselineTotal =
    bestDest.flightEstimate + bestDest.dailyCostEstimate * days;
  const targetBudget = parsedBudget
    ? Math.max(400, parsedBudget)
    : Math.round(baselineTotal / 50) * 50;

  const stayShare = Math.round((targetBudget - bestDest.flightEstimate) * 0.42);
  const foodShare = Math.round((targetBudget - bestDest.flightEstimate) * 0.28);
  const activityShare = Math.round((targetBudget - bestDest.flightEstimate) * 0.18);
  const bufferShare = Math.max(
    60,
    targetBudget -
      bestDest.flightEstimate -
      stayShare -
      foodShare -
      activityShare
  );

  return {
    id: `genie-${Date.now()}`,
    promptTitle: prompt.trim() || `${days}-Day ${bestDest.name} Trip`,
    badge: `${crew} Match ✨`,
    destinationId: bestDest.id,
    days,
    travelers,
    targetBudget,
    vibeSummary: bestDest.tagline,
    whyItFits: `Great match for a ${days}-day ${crew.toLowerCase()} trip!`,
    hiddenGems: bestDest.mustDo.slice(0, 3).map((m) => `${m.emoji} ${m.title}`),
    sampleBudget: {
      flights: Math.min(bestDest.flightEstimate, Math.round(targetBudget * 0.45)),
      accommodation: Math.max(120, stayShare),
      food: Math.max(80, foodShare),
      activities: Math.max(60, activityShare),
      shoppingBuffer: bufferShare,
    },
  };
}

export const PromptSuggester: React.FC<PromptSuggesterProps> = ({
  destinations,
  targetBudgetPerPerson,
  includeFlightsInBudget,
  currency,
  onApplySuggestion,
  onNextStep,
}) => {
  const [prompt, setPrompt] = useState(PROMPT_EXAMPLES[0]);
  const [crew, setCrew] = useState<CrewType>('Couple');
  const [isThinking, setIsThinking] = useState(false);
  const [result, setResult] = useState<TripSuggestion>(() =>
    analyzeTravelPrompt(PROMPT_EXAMPLES[0], 'Couple', destinations)
  );
  const [appliedId, setAppliedId] = useState<string | null>(null);

  const handleFindTrip = (e: React.FormEvent) => {
    e.preventDefault();
    setIsThinking(true);
    setTimeout(() => {
      setResult(analyzeTravelPrompt(prompt, crew, destinations));
      setIsThinking(false);
    }, 420);
  };

  const handleApply = (sug: TripSuggestion) => {
    const dest =
      destinations.find((d) => d.id === sug.destinationId) || destinations[0];
    onApplySuggestion(sug, dest);
    setAppliedId(sug.id);
    setTimeout(() => setAppliedId(null), 1800);
  };

  const matchedDest =
    destinations.find((d) => d.id === result.destinationId) || destinations[0];
  const matchedDisplayBudget = includeFlightsInBudget
    ? result.targetBudget
    : Math.max(150, result.targetBudget - result.sampleBudget.flights);

  return (
    <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Smart Trip Suggestions
        </h2>
        <p className="text-sm font-semibold text-slate-600">
          Tell us what you’re in the mood for, or pick a ready-made trip idea below.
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
                placeholder="e.g., 5 days cozy foodie trip in Japan under $1800"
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
                className="cartoon-btn bg-yellow-300 hover:bg-yellow-400 px-6 py-2.5 rounded-2xl font-display text-base font-bold text-slate-900 flex items-center gap-2"
              >
                <Wand2 className={`w-4 h-4 ${isThinking ? 'animate-spin' : ''}`} />
                {isThinking ? 'Finding Match...' : 'Find My Trip'}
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
                    Matching your best trip...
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
                    <span className="absolute top-3 left-3 cartoon-pill bg-yellow-300 px-3 py-0.5 rounded-full text-xs font-extrabold">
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
                        💰 ~{formatMoney(matchedDisplayBudget, currency)}/pp
                        {!includeFlightsInBudget && ' (excl. flights)'}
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
            const effectiveSugCost = includeFlightsInBudget
              ? sug.targetBudget
              : sug.sampleBudget.accommodation +
                sug.sampleBudget.food +
                sug.sampleBudget.activities +
                sug.sampleBudget.shoppingBuffer;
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
                      {formatMoney(effectiveSugCost, currency)}/pp
                    </span>
                    <span
                      className={`text-[10px] font-extrabold ${
                        effectiveSugCost <= targetBudgetPerPerson
                          ? 'text-emerald-700'
                          : 'text-rose-600'
                      }`}
                    >
                      {effectiveSugCost <= targetBudgetPerPerson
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
          className="cartoon-btn bg-emerald-300 hover:bg-emerald-400 px-6 py-3 rounded-2xl font-display font-bold text-base flex items-center gap-2"
        >
          Next: Plan Your Budget
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
};
