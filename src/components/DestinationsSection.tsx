import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Star,
  Check,
  Eye,
  X,
  Plus,
  Sparkles,
  Luggage,
  Lightbulb,
  ArrowRight,
  Globe2,
  Ticket,
  MapPin,
  ExternalLink,
  Loader2,
  Wallet,
  Plane,
  Bot,
  AlertTriangle,
  Shuffle,
  CalendarPlus,
} from 'lucide-react';
import type {
  ContinentRegion,
  CurrencyCode,
  CurrencyConfig,
  Destination,
  DestinationVibe,
  GlobalCityHit,
  ItineraryItem,
  MustDoSpot,
} from '../types/travel';
import {
  analyzeItineraryCapacity,
  findScheduledSpotItem,
} from '../utils/itineraryScheduler';
import {
  buildRealGlobalDestination,
  searchGlobalCities,
} from '../services/liveTravelService';
import { DestinationPhoto } from './DestinationPhoto';
import { InteractiveCityMap } from './InteractiveCityMap';
import {
  estimateDestinationTripTotal,
  formatMoney,
  getDestinationDailyCost,
  getEffectiveFlightEstimate,
} from '../utils/currency';

interface DestinationsSectionProps {
  destinations: Destination[];
  activeLiveDestination: Destination | null;
  selectedDestinationId: string;
  tripDays: number;
  targetBudgetPerPerson: number;
  initialVibe: 'All' | DestinationVibe;
  currency: CurrencyConfig;
  fxRates: Partial<Record<CurrencyCode, number>>;
  includeFlight: boolean;
  itinerary: ItineraryItem[];
  onToggleIncludeFlight: () => void;
  onSelectDestination: (dest: Destination) => void;
  onSelectLiveDestination: (dest: Destination) => void;
  onClearLiveDestination: () => void;
  onAddSpotToItinerary: (spot: MustDoSpot, dest: Destination) => void;
  onRebalanceItinerary: () => void;
  onAddDay: () => void;
  onNextStep: () => void;
  onAskMateyAI: (prompt?: string) => void;
}

const REGIONS: ('All Regions' | ContinentRegion)[] = [
  'All Regions',
  'Asia',
  'Europe',
  'Americas',
  'Africa & Middle East',
  'Oceania',
];

const SIMPLE_VIBES: ('All' | DestinationVibe)[] = [
  'All',
  'Culture',
  'Foodie',
  'Adventure',
  'Beach',
  'Nature',
  'Budget',
];

function formatSpotBadge(cost: number | null, currency: CurrencyConfig): string {
  if (cost === null) return 'Gate Info';
  if (cost === 0) return 'FREE';
  return formatMoney(cost, currency);
}

export const DestinationsSection: React.FC<DestinationsSectionProps> = ({
  destinations,
  activeLiveDestination,
  selectedDestinationId,
  tripDays,
  targetBudgetPerPerson,
  initialVibe,
  currency,
  fxRates,
  includeFlight,
  itinerary,
  onToggleIncludeFlight,
  onSelectDestination,
  onSelectLiveDestination,
  onClearLiveDestination,
  onAddSpotToItinerary,
  onRebalanceItinerary,
  onAddDay,
  onNextStep,
  onAskMateyAI,
}) => {
  const [search, setSearch] = useState('');
  const [activeRegion, setActiveRegion] = useState<
    'All Regions' | ContinentRegion
  >('All Regions');
  const [activeVibe, setActiveVibe] = useState<'All' | DestinationVibe>(
    initialVibe
  );
  const [withinBudgetOnly, setWithinBudgetOnly] = useState(false);
  const [inspecting, setInspecting] = useState<Destination | null>(null);
  const [justAddedSpotId, setJustAddedSpotId] = useState<string | null>(null);

  // Live Global Search State
  const [globalHits, setGlobalHits] = useState<GlobalCityHit[]>([]);
  const [isSearchingGlobal, setIsSearchingGlobal] = useState(false);
  const [planningCity, setPlanningCity] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const scheduleCapacity = useMemo(
    () => analyzeItineraryCapacity(itinerary, tripDays),
    [itinerary, tripDays]
  );

  useEffect(() => {
    setActiveVibe(initialVibe);
  }, [initialVibe]);

  useEffect(() => {
    if (!inspecting) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspecting(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspecting]);

  // Debounced live global city search
  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setGlobalHits([]);
      setIsSearchingGlobal(false);
      return;
    }
    let cancelled = false;
    setIsSearchingGlobal(true);
    setSearchError(null);
    const timer = setTimeout(async () => {
      try {
        const hits = await searchGlobalCities(q);
        if (!cancelled) {
          setGlobalHits(hits);
        }
      } catch {
        if (!cancelled) {
          setGlobalHits([]);
        }
      } finally {
        if (!cancelled) {
          setIsSearchingGlobal(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search]);

  const estimateTripTotal = (d: Destination) =>
    estimateDestinationTripTotal(d, tripDays, currency.code, includeFlight);

  const fittingCount = useMemo(
    () =>
      destinations.filter(
        (d) => estimateTripTotal(d) <= targetBudgetPerPerson
      ).length,
    [destinations, tripDays, targetBudgetPerPerson, includeFlight, currency.code]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return destinations
      .filter((d) => {
        const matchesRegion =
          activeRegion === 'All Regions' || d.region === activeRegion;
        const matchesVibe =
          activeVibe === 'All' || d.vibes.includes(activeVibe);
        const matchesBudget =
          !withinBudgetOnly || estimateTripTotal(d) <= targetBudgetPerPerson;
        const matchesQuery =
          !q ||
          d.name.toLowerCase().includes(q) ||
          d.country.toLowerCase().includes(q) ||
          d.region.toLowerCase().includes(q) ||
          d.tagline.toLowerCase().includes(q) ||
          d.mustDo.some((m) => m.title.toLowerCase().includes(q));
        return matchesRegion && matchesVibe && matchesBudget && matchesQuery;
      })
      .sort((a, b) => {
        const totalA = estimateTripTotal(a);
        const totalB = estimateTripTotal(b);
        const fitsA = totalA <= targetBudgetPerPerson ? 0 : 1;
        const fitsB = totalB <= targetBudgetPerPerson ? 0 : 1;
        if (fitsA !== fitsB) return fitsA - fitsB;
        return (
          Math.abs(totalA - targetBudgetPerPerson) -
          Math.abs(totalB - targetBudgetPerPerson)
        );
      });
  }, [
    destinations,
    search,
    activeRegion,
    activeVibe,
    withinBudgetOnly,
    tripDays,
    targetBudgetPerPerson,
    includeFlight,
    currency.code,
  ]);

  const handlePlanGlobalHit = async (hit: GlobalCityHit) => {
    const existing = destinations.find(
      (d) =>
        d.name.toLowerCase() === hit.name.toLowerCase() &&
        d.country.toLowerCase() === hit.country.toLowerCase()
    );
    if (existing) {
      setActiveRegion('All Regions');
      setActiveVibe('All');
      setWithinBudgetOnly(false);
      onSelectDestination(existing);
      setSearch('');
      setGlobalHits([]);
      setInspecting(existing);
      return;
    }

    setPlanningCity(`${hit.name}, ${hit.country}`);
    setSearchError(null);
    try {
      const liveDest = await buildRealGlobalDestination(hit, fxRates);
      onSelectLiveDestination(liveDest);
      setSearch('');
      setGlobalHits([]);
      setInspecting(liveDest);
    } catch {
      setSearchError(
        `Could not load live data for ${hit.name}. Please try again.`
      );
    } finally {
      setPlanningCity(null);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (globalHits.length > 0) {
      await handlePlanGlobalHit(globalHits[0]);
      return;
    }
    const q = search.trim();
    if (q.length < 2) return;
    setIsSearchingGlobal(true);
    try {
      const hits = await searchGlobalCities(q);
      if (hits.length > 0) {
        await handlePlanGlobalHit(hits[0]);
      } else {
        setSearchError(`No city found for "${q}". Try a nearby major city.`);
      }
    } finally {
      setIsSearchingGlobal(false);
    }
  };

  const handleQuickAddSpot = (spot: MustDoSpot, dest: Destination) => {
    onAddSpotToItinerary(spot, dest);
    setJustAddedSpotId(spot.id);
    setTimeout(() => setJustAddedSpotId(null), 1500);
  };

  return (
    <section className="relative max-w-7xl mx-auto px-4 sm:px-6 py-6">
      {/* Header + Live Worldwide Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Trips Matched to Your {formatMoney(targetBudgetPerPerson, currency)}{' '}
            Budget
          </h2>
          <p className="text-sm font-semibold text-slate-600">
            {fittingCount} curated destinations fit your {tripDays}-day budget—or search any city worldwide below (session-only, never clutters your list).
          </p>
        </div>

        {/* Worldwide Live Search Form */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-2 w-full lg:w-auto"
        >
          <div className="relative flex-1 lg:w-80">
            <Search className="w-4 h-4 text-slate-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search any city worldwide..."
              className="cartoon-input rounded-2xl pl-9 pr-9 py-2.5 text-xs sm:text-sm font-bold text-slate-900 w-full"
            />
            {isSearchingGlobal && (
              <Loader2 className="w-4 h-4 animate-spin text-sky-600 absolute right-3 top-1/2 -translate-y-1/2" />
            )}
          </div>

          <button
            type="submit"
            disabled={planningCity !== null || search.trim().length < 2}
            className="cartoon-btn bg-yellow-300 hover:bg-yellow-400 px-3 sm:px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold shrink-0 whitespace-nowrap"
          >
            {planningCity ? (
              'Planning...'
            ) : (
              <>
                <span className="sm:hidden">Plan ✨</span>
                <span className="hidden sm:inline">Plan City ✨</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Live Global City Search Results Drawer */}
      <AnimatePresence>
        {(globalHits.length > 0 || planningCity || searchError) && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="cartoon-card-sm rounded-3xl bg-sky-50 p-4 mb-6 space-y-3"
          >
            {planningCity ? (
              <div className="flex items-center justify-center gap-3 py-4 text-slate-900 font-bold">
                <Loader2 className="w-6 h-6 animate-spin text-sky-600" />
                <span>
                  Fetching real landmarks, photos, live weather & Google Map for{' '}
                  <strong>{planningCity}</strong>...
                </span>
              </div>
            ) : searchError ? (
              <div className="text-sm font-bold text-rose-600">{searchError}</div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-sky-800 flex items-center gap-1.5">
                    <Globe2 className="w-4 h-4" />
                    Worldwide Matches — Tap to plan for this session
                  </span>
                  <button
                    onClick={() => {
                      setGlobalHits([]);
                      setSearch('');
                    }}
                    className="text-xs font-extrabold text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {globalHits.slice(0, 4).map((hit) => (
                    <div
                      key={hit.id}
                      className="bg-white border-2 border-slate-900 rounded-2xl p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-slate-900 truncate flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          {hit.name}
                        </div>
                        <div className="text-[11px] font-bold text-slate-500 truncate">
                          {hit.admin1 ? `${hit.admin1}, ` : ''}
                          {hit.country}
                        </div>
                      </div>
                      <button
                        onClick={() => handlePlanGlobalHit(hit)}
                        className="cartoon-btn bg-emerald-300 hover:bg-emerald-400 px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0"
                      >
                        Plan ✨
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Session-Only Active Searched City Banner (Not Saved Across Reloads!) */}
      {activeLiveDestination && (
        <div className="cartoon-card-sm rounded-3xl bg-gradient-to-r from-emerald-100 via-sky-50 to-amber-100 p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-2xl border-2 border-slate-900 overflow-hidden shrink-0 bg-sky-100">
              <DestinationPhoto destination={activeLiveDestination} />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 bg-white border border-slate-900 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase mb-1">
                📍 Session Search · Not saved permanently
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                {activeLiveDestination.name}, {activeLiveDestination.country}
              </h3>
              <p className="text-xs font-bold text-slate-600">
                {activeLiveDestination.mustDo.length} real sights · Est.{' '}
                {formatMoney(
                  estimateTripTotal(activeLiveDestination),
                  currency
                )}{' '}
                for {tripDays}d · 🏨{' '}
                {formatMoney(
                  activeLiveDestination.realExpenses.stayPerNight,
                  currency
                )}
                /nt · 🍜{' '}
                {formatMoney(
                  activeLiveDestination.realExpenses.mealsPerDay,
                  currency
                )}
                /d · 🚇{' '}
                {formatMoney(
                  activeLiveDestination.realExpenses.transitPerDay,
                  currency
                )}
                /d ·{' '}
                {includeFlight ? (
                  <>
                    ✈️ ~
                    {formatMoney(
                      getEffectiveFlightEstimate(
                        activeLiveDestination,
                        currency.code
                      ),
                      currency
                    )}
                  </>
                ) : (
                  <span className="text-slate-500">✈️ Flight Off</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setInspecting(activeLiveDestination)}
              className="cartoon-btn bg-white hover:bg-slate-100 px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1"
            >
              <Eye className="w-3.5 h-3.5" />
              Tickets & Map
            </button>
            <button
              onClick={onClearLiveDestination}
              className="cartoon-btn bg-rose-200 hover:bg-rose-300 px-3 py-2 rounded-xl text-xs font-extrabold"
            >
              Clear Search
            </button>
          </div>
        </div>
      )}

      {/* Budget Filter + Region Filter Row */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <button
          onClick={() => setWithinBudgetOnly((v) => !v)}
          className={`cartoon-btn px-3.5 py-1 rounded-full text-xs font-extrabold flex items-center gap-1.5 ${
            withinBudgetOnly
              ? 'bg-emerald-300 text-slate-900'
              : 'bg-white hover:bg-emerald-50 text-slate-800'
          }`}
        >
          <Wallet className="w-3.5 h-3.5" />
          Within Budget ({fittingCount})
        </button>

        <button
          onClick={onToggleIncludeFlight}
          title="Toggle round-trip flight estimate in trip total (turn off for road/train trips)"
          className={`cartoon-btn px-3.5 py-1 rounded-full text-xs font-extrabold flex items-center gap-1.5 ${
            includeFlight
              ? 'bg-sky-200 text-slate-900'
              : 'bg-slate-200 text-slate-700'
          }`}
        >
          <Plane className="w-3.5 h-3.5" />
          {includeFlight ? 'Flight Included' : 'No Flight (Road/Train)'}
        </button>

        <span className="text-xs font-black uppercase text-slate-500 flex items-center gap-1 ml-1 mr-1">
          <Globe2 className="w-3.5 h-3.5" /> Region:
        </span>
        {REGIONS.map((region) => {
          const active = activeRegion === region;
          return (
            <button
              key={region}
              onClick={() => setActiveRegion(region)}
              className={`cartoon-btn px-3.5 py-1 rounded-full text-xs font-extrabold ${
                active
                  ? 'bg-sky-300 text-slate-900'
                  : 'bg-white hover:bg-sky-50 text-slate-700'
              }`}
            >
              {region}
            </button>
          );
        })}
      </div>

      {/* Vibe Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <span className="text-xs font-black uppercase text-slate-500 mr-1">
          Vibe:
        </span>
        {SIMPLE_VIBES.map((vibe) => {
          const active = activeVibe === vibe;
          return (
            <button
              key={vibe}
              onClick={() => setActiveVibe(vibe)}
              className={`cartoon-btn px-3.5 py-1 rounded-full text-xs font-extrabold ${
                active
                  ? 'bg-yellow-300 text-slate-900'
                  : 'bg-white hover:bg-amber-50 text-slate-700'
              }`}
            >
              {vibe}
            </button>
          );
        })}
      </div>

      {/* Destination Cards Grid */}
      {filtered.length === 0 ? (
        <div className="cartoon-card rounded-3xl bg-white p-8 text-center space-y-3">
          <div className="text-4xl">💸</div>
          <h3 className="font-display text-xl font-bold text-slate-900">
            No preset places matched those exact filters
          </h3>
          <p className="text-sm font-semibold text-slate-600">
            Try turning off “Within Budget” or resetting filters—or search any city in the bar above!
          </p>
          <button
            onClick={() => {
              setSearch('');
              setActiveRegion('All Regions');
              setActiveVibe('All');
              setWithinBudgetOnly(false);
            }}
            className="cartoon-btn bg-sky-300 px-5 py-2 rounded-2xl font-extrabold text-sm"
          >
            Show All Places
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((dest) => {
            const isSelected = dest.id === selectedDestinationId;
            const estTotal = estimateTripTotal(dest);
            const diff = targetBudgetPerPerson - estTotal;
            const fitsBudget = diff >= 0;
            const closeFit = !fitsBudget && estTotal <= targetBudgetPerPerson * 1.2;

            const majorActivities = dest.mustDo
              .filter((m) => m.isMajorActivity)
              .slice(0, 2);
            const fallbackMajors =
              majorActivities.length > 0
                ? majorActivities
                : dest.mustDo.slice(0, 2);

            return (
              <article
                key={dest.id}
                className={`cartoon-card cartoon-card-interactive rounded-3xl overflow-hidden flex flex-col justify-between bg-white relative group ${
                  isSelected ? 'ring-4 ring-yellow-300' : ''
                }`}
              >
                {isSelected && (
                  <div className="absolute top-3 left-3 z-20 bg-emerald-300 border-2 border-slate-900 rounded-xl px-2.5 py-1 shadow-[2px_2px_0px_#0f172a] text-[11px] font-black uppercase flex items-center gap-1 -rotate-6">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    Selected
                  </div>
                )}

                <div>
                  {/* Real Photo */}
                  <div className="relative h-44 border-b-3 border-slate-900 overflow-hidden bg-sky-100">
                    <DestinationPhoto
                      destination={dest}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute top-3 right-3 cartoon-pill bg-white/95 px-2.5 py-0.5 rounded-full text-xs font-extrabold flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-yellow-400 text-slate-900" />
                      {dest.rating}
                    </div>
                    <span className="absolute bottom-2.5 left-2.5 bg-white/95 border-2 border-slate-900 rounded-lg px-2 py-0.5 text-[10px] font-black uppercase">
                      {dest.region}
                    </span>
                    <span
                      className={`absolute bottom-2.5 right-2.5 border-2 border-slate-900 rounded-lg px-2 py-0.5 text-[10px] font-black ${
                        fitsBudget
                          ? 'bg-emerald-300 text-slate-900'
                          : closeFit
                          ? 'bg-amber-200 text-slate-900'
                          : 'bg-rose-200 text-slate-900'
                      }`}
                    >
                      {fitsBudget
                        ? '✅ Fits Budget'
                        : closeFit
                        ? '⚡ Close Fit'
                        : '💸 Over Goal'}
                    </span>
                  </div>

                  {/* Card Info */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-xl font-bold text-slate-900 leading-tight truncate">
                          {dest.name}
                        </h3>
                        <p className="text-xs font-extrabold text-slate-500 uppercase tracking-wide">
                          {dest.country}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-display text-base font-bold text-slate-900 leading-none">
                          {formatMoney(estTotal, currency)}
                        </div>
                        <span className="text-[10px] font-extrabold text-sky-700">
                          {tripDays}d est. total
                        </span>
                      </div>
                    </div>

                    {/* Clean Compact Real-World Baseline Strip */}
                    <div className="bg-sky-50 border-2 border-slate-900 rounded-xl px-2.5 py-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] font-extrabold text-slate-800">
                      <span>
                        🏨 {formatMoney(dest.realExpenses.stayPerNight, currency)}/nt
                      </span>
                      <span>
                        🍜 {formatMoney(dest.realExpenses.mealsPerDay, currency)}/d
                      </span>
                      <span>
                        🚇 {formatMoney(dest.realExpenses.transitPerDay, currency)}/d
                      </span>
                      <span className={includeFlight ? '' : 'text-slate-400 line-through'}>
                        ✈️{' '}
                        {includeFlight
                          ? `~${formatMoney(
                              getEffectiveFlightEstimate(dest, currency.code),
                              currency
                            )}`
                          : 'Off'}
                      </span>
                    </div>

                    {/* Clean 2-Line Major Activities Preview */}
                    <div className="pt-1 border-t-2 border-dashed border-slate-200 space-y-1">
                      <div className="text-[10px] font-black uppercase tracking-wider text-rose-600 flex items-center gap-1">
                        <Ticket className="w-3 h-3" />
                        Top Activities & Tickets
                      </div>
                      {fallbackMajors.map((act) => (
                        <div
                          key={act.id}
                          className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800"
                        >
                          <span className="truncate">
                            {act.emoji} {act.title}
                          </span>
                          <span className="bg-amber-100 border border-slate-900 rounded-md px-1.5 py-0.5 text-[10px] font-black shrink-0">
                            {formatSpotBadge(act.cost, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Buttons */}
                <div className="px-4 pb-4 pt-1 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setInspecting(dest)}
                      className="cartoon-btn bg-white hover:bg-slate-100 rounded-xl py-2 px-2.5 text-xs font-extrabold text-slate-900 flex items-center justify-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Tickets & Map
                    </button>
                    <button
                      onClick={() => onSelectDestination(dest)}
                      className={`cartoon-btn rounded-xl py-2 px-2.5 text-xs font-extrabold text-slate-900 flex items-center justify-center gap-1 ${
                        isSelected
                          ? 'bg-emerald-300'
                          : 'bg-yellow-300 hover:bg-yellow-400'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          Active
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          Plan
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Next Step */}
      <div className="mt-8 flex justify-end">
        <button
          onClick={onNextStep}
          className="cartoon-btn w-full sm:w-auto justify-center bg-sky-300 hover:bg-sky-400 px-6 py-3 rounded-2xl font-display font-bold text-base flex items-center gap-2"
        >
          Next: Smart Trip Suggestions
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      {/* Destination Details + Real Tickets + Google Map Modal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {inspecting && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setInspecting(null)}
                className="fixed inset-0 z-[100] bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4"
              >
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${inspecting.name} details and real tickets`}
                  onClick={(e) => e.stopPropagation()}
                  className="cartoon-card rounded-3xl sm:rounded-[2rem] bg-white max-w-3xl w-full max-h-[92vh] sm:max-h-[88vh] overflow-hidden flex flex-col"
                >
                  <div className="overflow-y-auto flex-1">
                    {/* Photo Header */}
                    <div className="relative h-44 sm:h-64 border-b-3 border-slate-900 bg-sky-100">
                      <DestinationPhoto destination={inspecting} />
                      <button
                        aria-label="Close details"
                        onClick={() => setInspecting(null)}
                        className="cartoon-btn absolute top-3 right-3 sm:top-4 sm:right-4 bg-white w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center"
                      >
                        <X className="w-5 h-5" />
                      </button>
                      <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:bottom-4 sm:left-4 bg-white/95 cartoon-card-sm rounded-2xl px-3.5 py-2">
                        <h3 className="font-display text-lg sm:text-2xl font-bold text-slate-900 truncate">
                          {inspecting.name}, {inspecting.country}
                        </h3>
                        <p className="text-[11px] sm:text-xs font-extrabold text-sky-600 truncate">
                          {inspecting.tagline}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
                      <p className="text-sm sm:text-base text-slate-700 font-semibold leading-relaxed">
                        {inspecting.description}
                      </p>

                      {/* Crisp Native DOM Interactive Map + Google Maps Link */}
                      <InteractiveCityMap
                        cityName={inspecting.name}
                        country={inspecting.country}
                        lat={inspecting.coordinates.lat}
                        lon={inspecting.coordinates.lon}
                        liveWeather={inspecting.liveWeather}
                        heightClass="h-44 sm:h-56"
                      />

                      {/* Real-World Daily & Flight Expense Baseline */}
                      <div className="bg-sky-50 border-2 border-slate-900 rounded-2xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="font-display text-base font-bold text-slate-900">
                              💸 Real-World Trip Expense Baseline
                            </h4>
                            <p className="text-[11px] font-bold text-slate-600">
                              {inspecting.realExpenses.expenseSource ||
                                'Verified Mid-Range Travel Baseline'}{' '}
                              · Best time: {inspecting.bestSeason}
                            </p>
                          </div>
                          <span className="text-xs font-extrabold bg-white border-2 border-slate-900 rounded-full px-3 py-0.5">
                            {inspecting.realExpenses.localCurrencyNote}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                          <div
                            className={`border-2 border-slate-900 rounded-xl p-2.5 ${
                              includeFlight ? 'bg-white' : 'bg-slate-100 opacity-75'
                            }`}
                          >
                            <div className="text-[10px] font-black uppercase text-slate-500">
                              ✈️ Flight RT {includeFlight ? '' : '(Off)'}
                            </div>
                            <div className="font-display font-bold text-base">
                              {includeFlight ? (
                                <>
                                  ~
                                  {formatMoney(
                                    getEffectiveFlightEstimate(
                                      inspecting,
                                      currency.code
                                    ),
                                    currency
                                  )}
                                </>
                              ) : (
                                <span className="text-slate-500 text-sm">
                                  Not counted
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="bg-white border-2 border-slate-900 rounded-xl p-2.5">
                            <div className="text-[10px] font-black uppercase text-slate-500">
                              🏨 Stay / Night
                            </div>
                            <div className="font-display font-bold text-base">
                              {formatMoney(
                                inspecting.realExpenses.stayPerNight,
                                currency
                              )}
                            </div>
                          </div>
                          <div className="bg-white border-2 border-slate-900 rounded-xl p-2.5">
                            <div className="text-[10px] font-black uppercase text-slate-500">
                              🍜 Meals / Day
                            </div>
                            <div className="font-display font-bold text-base">
                              {formatMoney(
                                inspecting.realExpenses.mealsPerDay,
                                currency
                              )}
                            </div>
                          </div>
                          <div className="bg-white border-2 border-slate-900 rounded-xl p-2.5">
                            <div className="text-[10px] font-black uppercase text-slate-500">
                              🚇 Transit / Day
                            </div>
                            <div className="font-display font-bold text-base">
                              {formatMoney(
                                inspecting.realExpenses.transitPerDay,
                                currency
                              )}
                            </div>
                          </div>
                          <div className="bg-emerald-100 border-2 border-slate-900 rounded-xl p-2.5 col-span-2 sm:col-span-1">
                            <div className="text-[10px] font-black uppercase text-slate-700">
                              💵 Daily Total
                            </div>
                            <div className="font-display font-bold text-base">
                              {formatMoney(
                                getDestinationDailyCost(inspecting),
                                currency
                              )}
                              /d
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Highlighted Major Activities & Real Ticket Prices */}
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                              🎟️ Major Activities & Real Ticket Data
                            </h4>
                            <p className="text-[11px] font-bold text-slate-600">
                              Scheduled: {scheduleCapacity.totalStops}/
                              {scheduleCapacity.maxComfortableStops} comfortable stops across{' '}
                              {tripDays}d (~{scheduleCapacity.totalHours}h /{' '}
                              {scheduleCapacity.maxComfortableHours}h max)
                            </p>
                          </div>
                          {scheduleCapacity.totalStops > 0 && (
                            <button
                              type="button"
                              onClick={onRebalanceItinerary}
                              className="cartoon-btn bg-violet-200 hover:bg-violet-300 px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5"
                            >
                              <Shuffle className="w-3.5 h-3.5" />
                              Smart Divide Across {tripDays}d
                            </button>
                          )}
                        </div>

                        {scheduleCapacity.isOverCapacity && (
                          <div className="bg-rose-100 border-2 border-slate-900 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="flex items-start gap-2 text-xs font-extrabold text-slate-900">
                              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                              <span>
                                Packed Schedule Warning: {scheduleCapacity.totalStops}{' '}
                                activities (~{scheduleCapacity.totalHours} hrs) can&apos;t all
                                finish comfortably in {tripDays} days (max{' '}
                                {scheduleCapacity.maxComfortableStops} stops /{' '}
                                {scheduleCapacity.maxComfortableHours} hrs). Recommend{' '}
                                {scheduleCapacity.recommendedMinDays} days or trimming{' '}
                                {Math.max(1, scheduleCapacity.excessStops)} activity!
                              </span>
                            </div>
                            {tripDays < 14 && (
                              <button
                                type="button"
                                onClick={onAddDay}
                                className="cartoon-btn bg-yellow-300 hover:bg-yellow-400 px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 shrink-0"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                                +1 Day
                              </button>
                            )}
                          </div>
                        )}

                        <div className="space-y-2.5">
                          {inspecting.mustDo.map((spot) => {
                            const scheduled = findScheduledSpotItem(itinerary, spot);
                            const added = Boolean(scheduled) || justAddedSpotId === spot.id;
                            const gmapHref =
                              spot.mapsUrl ||
                              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                `${spot.title}, ${inspecting.name}, ${inspecting.country}`
                              )}`;
                            return (
                              <div
                                key={spot.id}
                                className={`border-2 border-slate-900 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                  spot.isMajorActivity
                                    ? 'bg-amber-50'
                                    : 'bg-slate-50'
                                }`}
                              >
                                <div className="space-y-1">
                                  <div className="font-extrabold text-sm text-slate-900 flex flex-wrap items-center gap-2">
                                    <span className="text-lg">{spot.emoji}</span>
                                    {spot.title}
                                    {spot.isMajorActivity && (
                                      <span className="bg-yellow-300 border border-slate-900 rounded-full px-2 py-0.5 text-[10px] font-black uppercase">
                                        Major Activity
                                      </span>
                                    )}
                                    {scheduled && (
                                      <span className="bg-emerald-200 border border-slate-900 rounded-full px-2 py-0.5 text-[10px] font-black">
                                        Day {scheduled.day} · {scheduled.timeOfDay}
                                      </span>
                                    )}
                                    <span className="text-[11px] bg-white border border-slate-900 rounded-full px-2 py-0.5">
                                      {spot.timeOfDay} · {spot.duration}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-3 text-xs font-extrabold">
                                    <span className="text-sky-700">
                                      🎫 {spot.officialTicket}
                                    </span>
                                    <a
                                      href={gmapHref}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-rose-600 hover:underline inline-flex items-center gap-1"
                                    >
                                      Google Maps
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  </div>
                                  <p className="text-xs font-semibold text-slate-600">
                                    💡 {spot.tip}
                                  </p>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-xs font-black bg-white border-2 border-slate-900 rounded-xl px-2.5 py-1">
                                    {formatSpotBadge(spot.cost, currency)}
                                  </span>
                                  <button
                                    onClick={() =>
                                      handleQuickAddSpot(spot, inspecting)
                                    }
                                    title={
                                      scheduled
                                        ? `Scheduled on Day ${scheduled.day} (${scheduled.timeOfDay}) — click to remove`
                                        : 'Smartly add to least-loaded day & slot'
                                    }
                                    className={`cartoon-btn px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 ${
                                      added
                                        ? 'bg-emerald-300 hover:bg-rose-200'
                                        : 'bg-sky-300 hover:bg-sky-400'
                                    }`}
                                  >
                                    {scheduled ? (
                                      <>
                                        <Check className="w-3.5 h-3.5" /> Day {scheduled.day}
                                      </>
                                    ) : added ? (
                                      <>
                                        <Check className="w-3.5 h-3.5" /> Added
                                      </>
                                    ) : (
                                      <>
                                        <Plus className="w-3.5 h-3.5" /> Add
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-yellow-50 border-2 border-slate-900 rounded-2xl p-4">
                          <h4 className="font-display font-bold text-base flex items-center gap-1.5 mb-2">
                            <Lightbulb className="w-4 h-4 text-amber-500" />
                            Money-Saving Tips
                          </h4>
                          <ul className="space-y-1 text-xs font-bold text-slate-700 list-disc pl-4">
                            {inspecting.moneySavingTips.map((tip) => (
                              <li key={tip}>{tip}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="bg-sky-50 border-2 border-slate-900 rounded-2xl p-4">
                          <h4 className="font-display font-bold text-base flex items-center gap-1.5 mb-2">
                            <Luggage className="w-4 h-4 text-sky-600" />
                            Packing Checklist
                          </h4>
                          <ul className="space-y-1 text-xs font-bold text-slate-700 list-disc pl-4">
                            {inspecting.packingEssentials.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          onClick={() => {
                            const name = inspecting.name;
                            setInspecting(null);
                            onAskMateyAI(
                              `Give me today's live weather, best local street food, and a smart ${tripDays}-day plan for ${name} (${inspecting.country}).`
                            );
                          }}
                          className="cartoon-btn bg-sky-200 hover:bg-sky-300 px-4 py-2.5 rounded-2xl font-display font-bold text-sm flex items-center gap-1.5"
                        >
                          <Bot className="w-4 h-4" />
                          Ask Matey AI about {inspecting.name}
                        </button>
                        <button
                          onClick={() => {
                            onSelectDestination(inspecting);
                            setInspecting(null);
                          }}
                          className="cartoon-btn bg-yellow-300 hover:bg-yellow-400 px-6 py-3 rounded-2xl font-display font-bold text-base flex items-center gap-2"
                        >
                          <Sparkles className="w-5 h-5" />
                          Plan Trip to {inspecting.name}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
};
