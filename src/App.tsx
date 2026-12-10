import { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Sparkles } from 'lucide-react';
import {
  CURRENCIES,
  DESTINATIONS,
  buildDefaultItineraryForDestination,
} from './data/travelData';
import {
  buildRealGlobalDestination,
  fetchLiveExchangeRates,
  searchGlobalCities,
} from './services/liveTravelService';
import {
  estimateDestinationTripTotal,
  getEffectiveFlightEstimate,
} from './utils/currency';
import {
  analyzeItineraryCapacity,
  findScheduledSpotItem,
  pickBestDayAndSlot,
  rebalanceItineraryAcrossDays,
} from './utils/itineraryScheduler';
import type {
  AppTheme,
  BudgetBreakdown,
  CurrencyCode,
  Destination,
  DestinationVibe,
  ItineraryItem,
  MateyAction,
  MateyTripContext,
  MustDoSpot,
  TripSuggestion,
} from './types/travel';
import { FloatingWorldBackdrop } from './components/CartoonArt';
import { BudgetOnboarding } from './components/BudgetOnboarding';
import { Navbar, type ActiveTab } from './components/Navbar';
import { DestinationsSection } from './components/DestinationsSection';
import { PromptSuggester } from './components/PromptSuggester';
import { BudgetPlanner } from './components/BudgetPlanner';
import { ItineraryBuilder } from './components/ItineraryBuilder';
import { BoardingPassModal } from './components/BoardingPassModal';
import { MateyAiDrawer } from './components/MateyAiDrawer';
import { SettingsModal } from './components/SettingsModal';

function estimateBudgetForDestination(
  dest: Destination,
  days: number,
  currencyCode: CurrencyCode,
  includeFlight = true
): BudgetBreakdown {
  const realActivities = dest.mustDo.reduce(
    (sum, spot) => sum + (spot.cost ?? 0),
    0
  );
  return {
    flights: includeFlight ? getEffectiveFlightEstimate(dest, currencyCode) : 0,
    accommodation: dest.realExpenses.stayPerNight * days,
    food: dest.realExpenses.mealsPerDay * days,
    activities: realActivities,
    shoppingBuffer: dest.realExpenses.transitPerDay * days,
  };
}

function pickBestDestinationForBudget(
  budgetPerPersonUSD: number,
  days: number,
  preferredVibe: 'All' | DestinationVibe,
  currencyCode: CurrencyCode,
  includeFlight = true
): Destination {
  const candidates =
    preferredVibe === 'All'
      ? DESTINATIONS
      : DESTINATIONS.filter((d) => d.vibes.includes(preferredVibe));
  const pool = candidates.length > 0 ? candidates : DESTINATIONS;

  const sorted = [...pool].sort((a, b) => {
    const costA = estimateDestinationTripTotal(
      a,
      days,
      currencyCode,
      includeFlight
    );
    const costB = estimateDestinationTripTotal(
      b,
      days,
      currencyCode,
      includeFlight
    );
    const fitsA = costA <= budgetPerPersonUSD ? 0 : 1;
    const fitsB = costB <= budgetPerPersonUSD ? 0 : 1;
    if (fitsA !== fitsB) return fitsA - fitsB;
    return (
      Math.abs(costA - budgetPerPersonUSD) -
      Math.abs(costB - budgetPerPersonUSD)
    );
  });

  return sorted[0];
}

export function App() {
  const defaultDest = DESTINATIONS[0];

  const [hasConfiguredBudget, setHasConfiguredBudget] = useState(false);
  const [preferredVibe, setPreferredVibe] = useState<'All' | DestinationVibe>(
    'All'
  );
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>('USD');
  const [tripDays, setTripDays] = useState<number>(5);
  const [travelers, setTravelers] = useState<number>(2);
  const [targetBudgetPerPerson, setTargetBudgetPerPerson] =
    useState<number>(1500);
  const [includeFlight, setIncludeFlight] = useState<boolean>(true);

  // Session-only searched city (never persisted across reloads!)
  const [activeLiveDestination, setActiveLiveDestination] =
    useState<Destination | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    defaultDest.id
  );
  const [usingLiveTrip, setUsingLiveTrip] = useState(false);

  const [budget, setBudget] = useState<BudgetBreakdown>(() =>
    estimateBudgetForDestination(defaultDest, 5, 'USD', true)
  );
  const [itinerary, setItinerary] = useState<ItineraryItem[]>(() =>
    buildDefaultItineraryForDestination(defaultDest, 5)
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>('destinations');
  const [boardingPassOpen, setBoardingPassOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [fxRates, setFxRates] = useState<Partial<Record<CurrencyCode, number>>>(
    {}
  );

  const [mateyAiOpen, setMateyAiOpen] = useState(false);
  const [pendingMateyPrompt, setPendingMateyPrompt] = useState<string | null>(
    null
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem('travelmate_theme_v1') as AppTheme | null;
      if (saved === 'light' || saved === 'dark' || saved === 'ocean' || saved === 'sunset') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'light';
  });

  useEffect(() => {
    try {
      localStorage.removeItem('travelmate_trip_state_v1');
      localStorage.removeItem('travelmate_trip_state_v2');
      localStorage.removeItem('travelmate_trip_state_v3');
      localStorage.removeItem('travelmate_trip_state_v4');
    } catch {
      // Ignore storage errors
    }

    fetchLiveExchangeRates().then((rates) => {
      if (Object.keys(rates).length > 0) {
        setFxRates(rates);
      }
    });
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const popConfetti = () => {
    confetti({
      particleCount: 65,
      spread: 70,
      origin: { y: 0.65 },
      colors: ['#38BDF8', '#FACC15', '#FB7185', '#4ADE80', '#A78BFA'],
    });
  };

  const selectedDestination = useMemo(() => {
    if (usingLiveTrip && activeLiveDestination) {
      return activeLiveDestination;
    }
    return (
      DESTINATIONS.find((d) => d.id === selectedPresetId) || DESTINATIONS[0]
    );
  }, [usingLiveTrip, activeLiveDestination, selectedPresetId]);

  const liveCurrencies = useMemo(
    () =>
      CURRENCIES.map((c) => ({
        ...c,
        rateFromUSD: fxRates[c.code] ?? c.rateFromUSD,
      })),
    [fxRates]
  );

  const currency = useMemo(
    () =>
      liveCurrencies.find((c) => c.code === currencyCode) || liveCurrencies[0],
    [liveCurrencies, currencyCode]
  );

  const totalEstimatedCostPerPerson =
    budget.flights +
    budget.accommodation +
    budget.food +
    budget.activities +
    budget.shoppingBuffer;

  const isOverBudget =
    hasConfiguredBudget && totalEstimatedCostPerPerson > targetBudgetPerPerson;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('travelmate_theme_v1', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.overbudget = isOverBudget ? 'true' : 'false';
  }, [isOverBudget]);

  const itineraryTotalPerPerson = useMemo(
    () => itinerary.reduce((sum, item) => sum + item.cost, 0),
    [itinerary]
  );

  const handleStartPlanningFromBudget = (params: {
    currencyCode: CurrencyCode;
    budgetPerPersonUSD: number;
    days: number;
    travelers: number;
    preferredVibe: 'All' | DestinationVibe;
    includeFlight: boolean;
  }) => {
    const bestDest = pickBestDestinationForBudget(
      params.budgetPerPersonUSD,
      params.days,
      params.preferredVibe,
      params.currencyCode,
      params.includeFlight
    );
    setIncludeFlight(params.includeFlight);
    setCurrencyCode(params.currencyCode);
    setTargetBudgetPerPerson(params.budgetPerPersonUSD);
    setTripDays(params.days);
    setTravelers(params.travelers);
    setPreferredVibe(params.preferredVibe);
    setUsingLiveTrip(false);
    setSelectedPresetId(bestDest.id);
    setBudget(
      estimateBudgetForDestination(
        bestDest,
        params.days,
        params.currencyCode,
        params.includeFlight
      )
    );
    setItinerary(buildDefaultItineraryForDestination(bestDest, params.days));
    setActiveTab('destinations');
    setHasConfiguredBudget(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
    popConfetti();
    showToast(`Found trips for your budget! Best match: ${bestDest.name} ✈️`);
  };

  const handleChangeTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectLiveDestination = (liveDest: Destination) => {
    setActiveLiveDestination(liveDest);
    setUsingLiveTrip(true);
    setBudget(
      estimateBudgetForDestination(
        liveDest,
        tripDays,
        currencyCode,
        includeFlight
      )
    );
    setItinerary(buildDefaultItineraryForDestination(liveDest, tripDays));
    popConfetti();
    showToast(
      `Planned ${liveDest.name} (${liveDest.mustDo.length} real sights loaded)! 🌍`
    );
  };

  const handleSelectDestination = (dest: Destination) => {
    // Fix: if selecting a live-searched city (e.g. from its modal button), keep usingLiveTrip = true!
    if (dest.isLiveResult || dest.id === activeLiveDestination?.id) {
      handleSelectLiveDestination(dest);
      return;
    }
    setUsingLiveTrip(false);
    setSelectedPresetId(dest.id);
    setBudget(
      estimateBudgetForDestination(dest, tripDays, currencyCode, includeFlight)
    );
    setItinerary(buildDefaultItineraryForDestination(dest, tripDays));
    popConfetti();
    showToast(`Selected ${dest.name} for your ${tripDays}-day trip! ✈️`);
  };

  const handleClearLiveDestination = () => {
    setActiveLiveDestination(null);
    if (usingLiveTrip) {
      const fallback =
        DESTINATIONS.find((d) => d.id === selectedPresetId) || DESTINATIONS[0];
      setUsingLiveTrip(false);
      setBudget(
        estimateBudgetForDestination(
          fallback,
          tripDays,
          currencyCode,
          includeFlight
        )
      );
      setItinerary(buildDefaultItineraryForDestination(fallback, tripDays));
    }
  };

  const handleToggleIncludeFlight = () => {
    setIncludeFlight((prev) => {
      const next = !prev;
      setBudget((b) => ({
        ...b,
        flights: next
          ? getEffectiveFlightEstimate(selectedDestination, currencyCode)
          : 0,
      }));
      return next;
    });
  };

  const handleCurrencyChange = (nextCode: CurrencyCode) => {
    setCurrencyCode(nextCode);
    // Recalculate domestic vs international flight baseline when currency switches
    setBudget((prev) => ({
      ...prev,
      flights: includeFlight
        ? getEffectiveFlightEstimate(selectedDestination, nextCode)
        : 0,
    }));
  };

  const handleApplySuggestion = (sug: TripSuggestion, dest: Destination) => {
    const isLive = Boolean(dest.isLiveResult);
    setUsingLiveTrip(isLive);
    if (isLive) {
      setActiveLiveDestination(dest);
    } else {
      setSelectedPresetId(dest.id);
    }
    setTripDays(sug.days);
    setTravelers(sug.travelers);
    setTargetBudgetPerPerson(sug.targetBudget);
    setBudget(
      estimateBudgetForDestination(dest, sug.days, currencyCode, includeFlight)
    );
    setItinerary(buildDefaultItineraryForDestination(dest, sug.days));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    popConfetti();
    showToast(`Applied ${dest.name} (${sug.days} days) to your trip! ✨`);
  };

  const handleAddSpotToItinerary = (spot: MustDoSpot, dest: Destination) => {
    const existing = findScheduledSpotItem(itinerary, spot);
    if (existing) {
      setItinerary((prev) => prev.filter((item) => item.id !== existing.id));
      showToast(`Removed "${spot.title}" from Day ${existing.day}.`);
      return;
    }

    const placement = pickBestDayAndSlot(
      itinerary,
      tripDays,
      spot.timeOfDay,
      spot.duration
    );
    const nextItem: ItineraryItem = {
      id: `${spot.id}-${Date.now()}`,
      day: placement.day,
      title: spot.title,
      timeOfDay: placement.timeOfDay,
      duration: spot.duration,
      cost: spot.cost ?? 0,
      officialTicket: spot.officialTicket,
      category: spot.category,
      emoji: spot.emoji,
      booked: false,
      notes: spot.tip,
      mapsUrl:
        spot.mapsUrl ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${spot.title}, ${dest.name}, ${dest.country}`
        )}`,
    };
    const nextList = [...itinerary, nextItem];
    setItinerary(nextList);

    const cap = analyzeItineraryCapacity(nextList, tripDays);
    if (cap.isOverCapacity) {
      showToast(
        `Added "${spot.title}" to Day ${placement.day} — ⚠️ Schedule packed (${cap.totalStops}/${cap.maxComfortableStops} stops for ${tripDays}d)! Consider +1 Day.`
      );
    } else {
      showToast(
        `Added "${spot.title}" to Day ${placement.day} (${placement.timeOfDay})! 🗓️`
      );
    }
  };

  const handleRebalanceItinerary = () => {
    const balanced = rebalanceItineraryAcrossDays(itinerary, tripDays);
    setItinerary(balanced);
    const cap = analyzeItineraryCapacity(balanced, tripDays);
    showToast(
      cap.isOverCapacity
        ? `Divided ${balanced.length} activities across ${tripDays}d — ⚠️ still packed (need ~${cap.recommendedMinDays}d)!`
        : `Smart-divided ${balanced.length} activities across ${tripDays} days! ⚡`
    );
  };

  const handleAddTripDay = () => {
    if (tripDays >= 14) return;
    const nextDays = tripDays + 1;
    setTripDays(nextDays);
    setBudget((prev) => ({
      ...prev,
      accommodation: selectedDestination.realExpenses.stayPerNight * nextDays,
      food: selectedDestination.realExpenses.mealsPerDay * nextDays,
      shoppingBuffer: selectedDestination.realExpenses.transitPerDay * nextDays,
    }));
    setItinerary((prev) => rebalanceItineraryAcrossDays(prev, nextDays));
    showToast(`Extended to ${nextDays} days & re-divided your activities! 🗓️`);
  };

  const handleAddItineraryItem = (item: Omit<ItineraryItem, 'id'>) => {
    setItinerary((prev) => [
      ...prev,
      {
        ...item,
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      },
    ]);
    showToast(`Added "${item.title}" to Day ${item.day}! ✨`);
  };

  const handleToggleBooked = (id: string) => {
    setItinerary((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, booked: !item.booked } : item
      )
    );
  };

  const handleDeleteItineraryItem = (id: string) => {
    setItinerary((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMoveItineraryItem = (id: string, dir: 'up' | 'down') => {
    setItinerary((prev) => {
      const target = prev.find((i) => i.id === id);
      if (!target) return prev;
      const dayList = prev.filter((i) => i.day === target.day);
      const otherList = prev.filter((i) => i.day !== target.day);
      const idx = dayList.findIndex((i) => i.id === id);
      const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= dayList.length) return prev;
      const reordered = [...dayList];
      [reordered[idx], reordered[swapIdx]] = [
        reordered[swapIdx],
        reordered[idx],
      ];
      return [...otherList, ...reordered];
    });
  };

  const handleOpenBoardingPass = () => {
    setBoardingPassOpen(true);
    popConfetti();
  };

  const openMateyAI = (prompt?: string) => {
    if (prompt && prompt.trim()) {
      setPendingMateyPrompt(prompt.trim());
    }
    setMateyAiOpen(true);
  };

  const handleExecuteMateyAction = async (action: MateyAction) => {
    if (action.type === 'add_itinerary') {
      handleAddItineraryItem({
        day: Math.min(Math.max(1, action.day), tripDays),
        title: action.title,
        timeOfDay: action.timeOfDay,
        duration: '2 hrs',
        cost: action.costUSD,
        category: action.category ?? 'Sightseeing',
        emoji: action.emoji ?? '📍',
        booked: false,
        notes: action.notes,
      });
      return;
    }

    if (action.type === 'set_days') {
      const nextDays = Math.min(14, Math.max(2, action.days));
      setTripDays(nextDays);
      setBudget((prev) => ({
        ...prev,
        accommodation: selectedDestination.realExpenses.stayPerNight * nextDays,
        food: selectedDestination.realExpenses.mealsPerDay * nextDays,
        shoppingBuffer: selectedDestination.realExpenses.transitPerDay * nextDays,
      }));
      showToast(`Updated trip duration to ${nextDays} days! 🗓️`);
      return;
    }

    if (action.type === 'set_budget') {
      const usdGoal =
        action.budgetNative / Math.max(0.01, currency.rateFromUSD);
      setTargetBudgetPerPerson(usdGoal);
      showToast(`Updated budget goal from Matey AI! 🎯`);
      return;
    }

    if (action.type === 'toggle_flight') {
      setIncludeFlight(action.includeFlight);
      setBudget((b) => ({
        ...b,
        flights: action.includeFlight
          ? getEffectiveFlightEstimate(selectedDestination, currencyCode)
          : 0,
      }));
      showToast(
        action.includeFlight
          ? 'Flight included in budget! ✈️'
          : 'Switched to No Flight (Road/Train)! 🚆'
      );
      return;
    }

    if (action.type === 'plan_city') {
      const cityQuery = action.city.trim();
      const curatedMatch = DESTINATIONS.find(
        (d) => d.name.toLowerCase() === cityQuery.toLowerCase()
      );
      if (curatedMatch) {
        handleSelectDestination(curatedMatch);
        setActiveTab('destinations');
        return;
      }
      try {
        showToast(`Looking up live travel data for ${cityQuery}... 🌍`);
        const hits = await searchGlobalCities(cityQuery);
        if (hits.length > 0) {
          const liveDest = await buildRealGlobalDestination(hits[0], fxRates);
          handleSelectLiveDestination(liveDest);
          setActiveTab('destinations');
        } else {
          showToast(`Could not find "${cityQuery}" — try typing it in the search box.`);
        }
      } catch {
        showToast(`Failed loading live data for "${cityQuery}".`);
      }
    }
  };

  const mateyContext: MateyTripContext = {
    destination: selectedDestination,
    tripDays,
    travelers,
    targetBudgetPerPerson,
    totalEstimatedCostPerPerson,
    budget,
    includeFlight,
    currency,
    itinerary,
  };

  return (
    <div className="relative min-h-screen flex flex-col">
      <FloatingWorldBackdrop />

      {!hasConfiguredBudget ? (
        <BudgetOnboarding
          currencies={liveCurrencies}
          initialCurrencyCode={currencyCode}
          initialBudgetUSD={targetBudgetPerPerson}
          initialDays={tripDays}
          initialTravelers={travelers}
          initialIncludeFlight={includeFlight}
          onOpenSettings={() => setSettingsOpen(true)}
          onStartPlanning={handleStartPlanningFromBudget}
        />
      ) : (
        <>
          <Navbar
            activeTab={activeTab}
            onChangeTab={handleChangeTab}
            selectedDestination={selectedDestination}
            tripDays={tripDays}
            targetBudgetPerPerson={targetBudgetPerPerson}
            totalEstimatedCost={totalEstimatedCostPerPerson}
            currencies={liveCurrencies}
            currency={currency}
            onChangeCurrency={handleCurrencyChange}
            onEditBudget={() => setHasConfiguredBudget(false)}
            onOpenBoardingPass={handleOpenBoardingPass}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <main className="flex-1 pt-2">

            <AnimatePresence mode="wait">
              {activeTab === 'destinations' && (
                <motion.div
                  key="tab-destinations"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  <DestinationsSection
                    destinations={DESTINATIONS}
                    activeLiveDestination={activeLiveDestination}
                    selectedDestinationId={selectedDestination.id}
                    tripDays={tripDays}
                    targetBudgetPerPerson={targetBudgetPerPerson}
                    includeFlight={includeFlight}
                    itinerary={itinerary}
                    onToggleIncludeFlight={handleToggleIncludeFlight}
                    initialVibe={preferredVibe}
                    currency={currency}
                    fxRates={fxRates}
                    onSelectDestination={handleSelectDestination}
                    onSelectLiveDestination={handleSelectLiveDestination}
                    onClearLiveDestination={handleClearLiveDestination}
                    onAddSpotToItinerary={handleAddSpotToItinerary}
                    onRebalanceItinerary={handleRebalanceItinerary}
                    onAddDay={handleAddTripDay}
                    onNextStep={() => handleChangeTab('suggestions')}
                    onAskMateyAI={openMateyAI}
                  />
                </motion.div>
              )}

              {activeTab === 'suggestions' && (
                <motion.div
                  key="tab-suggestions"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  <PromptSuggester
                    destinations={
                      activeLiveDestination
                        ? [activeLiveDestination, ...DESTINATIONS]
                        : DESTINATIONS
                    }
                    targetBudgetPerPerson={targetBudgetPerPerson}
                    currency={currency}
                    currencies={liveCurrencies}
                    fxRates={fxRates}
                    includeFlight={includeFlight}
                    onApplySuggestion={handleApplySuggestion}
                    onNextStep={() => handleChangeTab('budget')}
                  />
                </motion.div>
              )}

              {activeTab === 'budget' && (
                <motion.div
                  key="tab-budget"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  <BudgetPlanner
                    destination={selectedDestination}
                    tripDays={tripDays}
                    travelers={travelers}
                    targetBudgetPerPerson={targetBudgetPerPerson}
                    budget={budget}
                    itineraryTotalPerPerson={itineraryTotalPerPerson}
                    currency={currency}
                    includeFlight={includeFlight}
                    onToggleIncludeFlight={handleToggleIncludeFlight}
                    onChangeDays={(newDays) => {
                      setTripDays(newDays);
                      setBudget((prev) => ({
                        ...prev,
                        accommodation:
                          selectedDestination.realExpenses.stayPerNight * newDays,
                        food:
                          selectedDestination.realExpenses.mealsPerDay * newDays,
                        shoppingBuffer:
                          selectedDestination.realExpenses.transitPerDay * newDays,
                      }));
                      setItinerary((prev) =>
                        rebalanceItineraryAcrossDays(prev, newDays)
                      );
                    }}
                    onChangeTravelers={setTravelers}
                    onChangeTargetBudget={setTargetBudgetPerPerson}
                    onChangeBudgetField={(field, val) =>
                      setBudget((prev) => ({ ...prev, [field]: val }))
                    }
                    onSyncItineraryToBudget={() => {
                      setBudget((prev) => ({
                        ...prev,
                        activities: itineraryTotalPerPerson,
                      }));
                      showToast(
                        'Synced Activities budget from your Itinerary! 💸'
                      );
                    }}
                    onResetBudgetToEstimate={() => {
                      setBudget(
                        estimateBudgetForDestination(
                          selectedDestination,
                          tripDays,
                          currencyCode,
                          includeFlight
                        )
                      );
                      showToast(
                        `Reset budget to ${selectedDestination.name} real estimates!`
                      );
                    }}
                    onNextStep={() => handleChangeTab('itinerary')}
                  />
                </motion.div>
              )}

              {activeTab === 'itinerary' && (
                <motion.div
                  key="tab-itinerary"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  <ItineraryBuilder
                    destination={selectedDestination}
                    tripDays={tripDays}
                    itinerary={itinerary}
                    currency={currency}
                    onAddDay={handleAddTripDay}
                    onAddItem={handleAddItineraryItem}
                    onToggleSpot={handleAddSpotToItinerary}
                    onRebalanceItinerary={handleRebalanceItinerary}
                    onToggleBooked={handleToggleBooked}
                    onDeleteItem={handleDeleteItineraryItem}
                    onMoveItem={handleMoveItineraryItem}
                    onAutoFillItinerary={() => {
                      setItinerary(
                        buildDefaultItineraryForDestination(
                          selectedDestination,
                          tripDays
                        )
                      );
                      popConfetti();
                      showToast(
                        `Filled ${selectedDestination.name} major activities across ${tripDays} days! ✨`
                      );
                    }}
                    onOpenBoardingPass={handleOpenBoardingPass}
                    onAskMateyAI={openMateyAI}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          {/* Footer */}
          <footer className="relative z-10 mt-10 border-t-3 border-slate-900 bg-yellow-200 pt-6 pb-20 sm:pb-6 px-4">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
              <div>
                <div className="font-display text-2xl font-bold text-slate-900">
                  ✈️ TravelMate
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-700">
                  Budget-first worldwide trip planner powered by Google Maps embeds, Open-Meteo, Wikivoyage & Wikipedia.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  onClick={() => setHasConfiguredBudget(false)}
                  className="cartoon-btn bg-white px-4 py-1.5 rounded-full text-xs font-extrabold"
                >
                  🎯 Change Budget
                </button>
                <button
                  onClick={handleOpenBoardingPass}
                  className="cartoon-btn bg-emerald-300 px-4 py-1.5 rounded-full text-xs font-extrabold"
                >
                  🎫 Boarding Pass
                </button>
              </div>
            </div>
          </footer>

          <BoardingPassModal
            open={boardingPassOpen}
            onClose={() => setBoardingPassOpen(false)}
            destination={selectedDestination}
            tripDays={tripDays}
            travelers={travelers}
            budget={budget}
            itinerary={itinerary}
            currency={currency}
            includeFlight={includeFlight}
          />

          {/* Floating Global Matey AI Launcher (kept below modals z-30, sleek on mobile) */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => openMateyAI()}
            aria-label="Open Matey AI assistant"
            className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-30 cartoon-btn bg-gradient-to-r from-yellow-300 via-amber-300 to-sky-200 px-3 py-2 sm:px-4 sm:py-3 rounded-full flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-extrabold text-slate-900"
          >
            <Bot className="w-4 h-4 text-slate-900" />
            <span>Ask Matey AI</span>
            <Sparkles className="w-3.5 h-3.5 text-rose-600" />
          </motion.button>

          <MateyAiDrawer
            open={mateyAiOpen}
            onClose={() => setMateyAiOpen(false)}
            context={mateyContext}
            pendingPrompt={pendingMateyPrompt}
            onClearPendingPrompt={() => setPendingMateyPrompt(null)}
            onExecuteAction={handleExecuteMateyAction}
          />
        </>
      )}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onChangeTheme={setTheme}
        isOverBudget={isOverBudget}
      />

      {/* Toast Notification Pill (centered bottom so it never overlaps buttons) */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.94 }}
            className="fixed bottom-16 sm:bottom-5 left-1/2 -translate-x-1/2 z-[110] cartoon-card-sm bg-yellow-300 rounded-2xl px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-900 max-w-[90vw] sm:max-w-md text-center"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
