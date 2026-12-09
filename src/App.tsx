import { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CURRENCIES,
  DESTINATIONS,
  buildDefaultItineraryForDestination,
} from './data/travelData';
import { fetchLiveExchangeRates } from './services/liveTravelService';
import { getEffectiveFlightEstimate } from './utils/currency';
import type {
  BudgetBreakdown,
  CurrencyCode,
  Destination,
  DestinationVibe,
  ItineraryItem,
  MustDoSpot,
  TripSuggestion,
} from './types/travel';
import { FloatingWorldBackdrop } from './components/CartoonArt';
import { BudgetOnboarding } from './components/BudgetOnboarding';
import { Navbar, type ActiveTab } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { DestinationsSection } from './components/DestinationsSection';
import { PromptSuggester } from './components/PromptSuggester';
import { BudgetPlanner } from './components/BudgetPlanner';
import { ItineraryBuilder } from './components/ItineraryBuilder';
import { BoardingPassModal } from './components/BoardingPassModal';

function estimateBudgetForDestination(
  dest: Destination,
  days: number,
  currencyCode: CurrencyCode,
  includeFlights: boolean
): BudgetBreakdown {
  const realActivities = dest.mustDo.reduce(
    (sum, spot) => sum + (spot.cost ?? 0),
    0
  );
  return {
    flights: includeFlights
      ? getEffectiveFlightEstimate(dest, currencyCode)
      : 0,
    accommodation: dest.realExpenses.stayPerNight * days,
    food: dest.realExpenses.mealsPerDay * days,
    activities: realActivities > 0 ? realActivities : 60,
    shoppingBuffer: dest.realExpenses.transitPerDay * days + 60,
  };
}

function pickBestDestinationForBudget(
  budgetPerPersonUSD: number,
  days: number,
  preferredVibe: 'All' | DestinationVibe,
  currencyCode: CurrencyCode,
  includeFlights: boolean
): Destination {
  const candidates =
    preferredVibe === 'All'
      ? DESTINATIONS
      : DESTINATIONS.filter((d) => d.vibes.includes(preferredVibe));
  const pool = candidates.length > 0 ? candidates : DESTINATIONS;

  const sorted = [...pool].sort((a, b) => {
    const flightA = includeFlights
      ? getEffectiveFlightEstimate(a, currencyCode)
      : 0;
    const flightB = includeFlights
      ? getEffectiveFlightEstimate(b, currencyCode)
      : 0;
    const costA = flightA + a.dailyCostEstimate * days;
    const costB = flightB + b.dailyCostEstimate * days;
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
  const [includeFlightsInBudget, setIncludeFlightsInBudget] =
    useState<boolean>(false);

  // Session-only searched city (never persisted across reloads!)
  const [activeLiveDestination, setActiveLiveDestination] =
    useState<Destination | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    defaultDest.id
  );
  const [usingLiveTrip, setUsingLiveTrip] = useState(false);

  const [budget, setBudget] = useState<BudgetBreakdown>(() =>
    estimateBudgetForDestination(defaultDest, 5, 'USD', false)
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

  const isBudgetLow =
    hasConfiguredBudget && totalEstimatedCostPerPerson > targetBudgetPerPerson;

  useEffect(() => {
    document.body.classList.toggle('budget-alert-theme', isBudgetLow);
    return () => {
      document.body.classList.remove('budget-alert-theme');
    };
  }, [isBudgetLow]);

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
    includeFlights: boolean;
  }) => {
    const bestDest = pickBestDestinationForBudget(
      params.budgetPerPersonUSD,
      params.days,
      params.preferredVibe,
      params.currencyCode,
      params.includeFlights
    );
    setCurrencyCode(params.currencyCode);
    setTargetBudgetPerPerson(params.budgetPerPersonUSD);
    setTripDays(params.days);
    setTravelers(params.travelers);
    setPreferredVibe(params.preferredVibe);
    setIncludeFlightsInBudget(params.includeFlights);
    setUsingLiveTrip(false);
    setSelectedPresetId(bestDest.id);
    setBudget(
      estimateBudgetForDestination(
        bestDest,
        params.days,
        params.currencyCode,
        params.includeFlights
      )
    );
    setItinerary(buildDefaultItineraryForDestination(bestDest, params.days));
    setActiveTab('destinations');
    setHasConfiguredBudget(true);
    popConfetti();
    showToast(`Found trips for your budget! Best match: ${bestDest.name} ✈️`);
  };

  const handleSelectLiveDestination = (liveDest: Destination) => {
    const nextBudget = estimateBudgetForDestination(
      liveDest,
      tripDays,
      currencyCode,
      includeFlightsInBudget
    );
    const nextTotal =
      nextBudget.flights +
      nextBudget.accommodation +
      nextBudget.food +
      nextBudget.activities +
      nextBudget.shoppingBuffer;
    setActiveLiveDestination(liveDest);
    setUsingLiveTrip(true);
    setBudget(nextBudget);
    setItinerary(buildDefaultItineraryForDestination(liveDest, tripDays));
    if (nextTotal > targetBudgetPerPerson) {
      showToast(
        `⚠️ Budget Warning: ${liveDest.name} exceeds your budget! Switched to Red Alert mode.`
      );
    } else {
      popConfetti();
      showToast(
        `Planned ${liveDest.name} (${liveDest.mustDo.length} real sights loaded)! 🌍`
      );
    }
  };

  const handleSelectDestination = (dest: Destination) => {
    // Fix: if selecting a live-searched city (e.g. from its modal button), keep usingLiveTrip = true!
    if (dest.isLiveResult || dest.id === activeLiveDestination?.id) {
      handleSelectLiveDestination(dest);
      return;
    }
    const nextBudget = estimateBudgetForDestination(
      dest,
      tripDays,
      currencyCode,
      includeFlightsInBudget
    );
    const nextTotal =
      nextBudget.flights +
      nextBudget.accommodation +
      nextBudget.food +
      nextBudget.activities +
      nextBudget.shoppingBuffer;
    setUsingLiveTrip(false);
    setSelectedPresetId(dest.id);
    setBudget(nextBudget);
    setItinerary(buildDefaultItineraryForDestination(dest, tripDays));
    if (nextTotal > targetBudgetPerPerson) {
      showToast(
        `⚠️ Budget Warning: ${dest.name} exceeds your goal! Switched to Red Alert mode.`
      );
    } else {
      popConfetti();
      showToast(`Selected ${dest.name} for your ${tripDays}-day trip! ✈️`);
    }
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
          includeFlightsInBudget
        )
      );
      setItinerary(buildDefaultItineraryForDestination(fallback, tripDays));
    }
  };

  const handleToggleIncludeFlights = (checked: boolean) => {
    setIncludeFlightsInBudget(checked);
    const flightCost = checked
      ? getEffectiveFlightEstimate(selectedDestination, currencyCode)
      : 0;
    const nextTotal =
      flightCost +
      budget.accommodation +
      budget.food +
      budget.activities +
      budget.shoppingBuffer;
    setBudget((prev) => ({
      ...prev,
      flights: flightCost,
    }));
    if (checked) {
      if (nextTotal > targetBudgetPerPerson) {
        showToast(
          `⚠️ Added estimated flights for ${selectedDestination.name} — total now exceeds your goal.`
        );
      } else {
        showToast(
          `Added estimated flights for ${selectedDestination.name} to budget! ✈️`
        );
      }
    } else {
      showToast('Removed flight prices from budget (stay & local costs only).');
    }
  };

  const handleCurrencyChange = (nextCode: CurrencyCode) => {
    setCurrencyCode(nextCode);
    // Only recalculate flight baseline when flights are included in budget
    setBudget((prev) => ({
      ...prev,
      flights: includeFlightsInBudget
        ? getEffectiveFlightEstimate(selectedDestination, nextCode)
        : 0,
    }));
  };

  const handleApplySuggestion = (sug: TripSuggestion, dest: Destination) => {
    setUsingLiveTrip(dest.isLiveResult ?? false);
    if (!dest.isLiveResult) {
      setSelectedPresetId(dest.id);
    }
    setTripDays(sug.days);
    setTravelers(sug.travelers);
    const appliedBudget = {
      ...sug.sampleBudget,
      flights: includeFlightsInBudget
        ? getEffectiveFlightEstimate(dest, currencyCode)
        : 0,
    };
    setBudget(appliedBudget);
    setItinerary(buildDefaultItineraryForDestination(dest, sug.days));
    const appliedTotal =
      appliedBudget.flights +
      appliedBudget.accommodation +
      appliedBudget.food +
      appliedBudget.activities +
      appliedBudget.shoppingBuffer;
    if (appliedTotal > targetBudgetPerPerson) {
      showToast(
        `⚠️ Applied ${dest.name} (${sug.days}d) — exceeds your goal! Switched to Red Alert mode.`
      );
    } else {
      popConfetti();
      showToast(`Applied ${dest.name} (${sug.days} days) to your trip! ✨`);
    }
  };

  const handleAddSpotToItinerary = (spot: MustDoSpot, dest: Destination) => {
    setItinerary((prev) => [
      ...prev,
      {
        id: `${spot.id}-${Date.now()}`,
        day: 1,
        title: `${spot.title} (${dest.name})`,
        timeOfDay: spot.timeOfDay,
        duration: spot.duration,
        cost: spot.cost ?? 0,
        officialTicket: spot.officialTicket,
        category: spot.category,
        emoji: spot.emoji,
        booked: false,
        notes: spot.tip,
        mapsUrl: spot.mapsUrl,
      },
    ]);
    showToast(`Added "${spot.title}" to Day 1! 🗓️`);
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

  return (
    <div className="relative min-h-screen flex flex-col">
      <FloatingWorldBackdrop isLowBudget={isBudgetLow} />

      {!hasConfiguredBudget ? (
        <BudgetOnboarding
          currencies={liveCurrencies}
          initialCurrencyCode={currencyCode}
          initialBudgetUSD={targetBudgetPerPerson}
          initialDays={tripDays}
          initialTravelers={travelers}
          initialIncludeFlights={includeFlightsInBudget}
          onStartPlanning={handleStartPlanningFromBudget}
        />
      ) : (
        <>
          <Navbar
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            selectedDestination={selectedDestination}
            tripDays={tripDays}
            travelers={travelers}
            targetBudgetPerPerson={targetBudgetPerPerson}
            totalEstimatedCost={totalEstimatedCostPerPerson}
            isLowBudget={isBudgetLow}
            currencies={liveCurrencies}
            currency={currency}
            onChangeCurrency={handleCurrencyChange}
            onEditBudget={() => setHasConfiguredBudget(false)}
            onOpenBoardingPass={handleOpenBoardingPass}
          />

          <main className="flex-1">
            <HeroSection
              selectedDestinationName={selectedDestination.name}
              selectedCountry={selectedDestination.country}
              tripDays={tripDays}
              travelers={travelers}
              targetBudgetPerPerson={targetBudgetPerPerson}
              totalEstimatedCost={totalEstimatedCostPerPerson}
              currency={currency}
              isLowBudget={isBudgetLow}
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              onEditBudget={() => setHasConfiguredBudget(false)}
              onMatchBudgetToTrip={() => {
                setTargetBudgetPerPerson(totalEstimatedCostPerPerson);
                popConfetti();
                showToast(
                  `Updated budget goal to match ${selectedDestination.name}! 🎯`
                );
              }}
              onOpenBoardingPass={handleOpenBoardingPass}
            />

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
                    travelers={travelers}
                    targetBudgetPerPerson={targetBudgetPerPerson}
                    includeFlightsInBudget={includeFlightsInBudget}
                    initialVibe={preferredVibe}
                    currency={currency}
                    fxRates={fxRates}
                    onSelectDestination={handleSelectDestination}
                    onSelectLiveDestination={handleSelectLiveDestination}
                    onClearLiveDestination={handleClearLiveDestination}
                    onToggleIncludeFlights={handleToggleIncludeFlights}
                    onAddSpotToItinerary={handleAddSpotToItinerary}
                    onNextStep={() => setActiveTab('suggestions')}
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
                    includeFlightsInBudget={includeFlightsInBudget}
                    currency={currency}
                    onApplySuggestion={handleApplySuggestion}
                    onNextStep={() => setActiveTab('budget')}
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
                    includeFlightsInBudget={includeFlightsInBudget}
                    currency={currency}
                    onChangeDays={(newDays) => {
                      const ratio = newDays / Math.max(1, tripDays);
                      setTripDays(newDays);
                      setBudget((prev) => ({
                        ...prev,
                        accommodation:
                          Math.round((prev.accommodation * ratio) / 10) * 10,
                        food: Math.round((prev.food * ratio) / 10) * 10,
                      }));
                      setItinerary((prev) =>
                        prev.map((item) =>
                          item.day > newDays ? { ...item, day: newDays } : item
                        )
                      );
                    }}
                    onChangeTravelers={setTravelers}
                    onChangeTargetBudget={setTargetBudgetPerPerson}
                    onToggleIncludeFlights={handleToggleIncludeFlights}
                    onChangeBudgetField={(field, val) => {
                      if (field === 'flights') {
                        setIncludeFlightsInBudget(val > 0);
                      }
                      setBudget((prev) => ({ ...prev, [field]: val }));
                    }}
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
                          includeFlightsInBudget
                        )
                      );
                      showToast(
                        `Reset budget to ${selectedDestination.name} real estimates!`
                      );
                    }}
                    onNextStep={() => setActiveTab('itinerary')}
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
                    onAddDay={() =>
                      setTripDays((prev) => Math.min(14, prev + 1))
                    }
                    onAddItem={handleAddItineraryItem}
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
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          {/* Footer */}
          <footer
            className={`relative z-10 mt-10 border-t-3 py-6 px-4 transition-colors duration-300 ${
              isBudgetLow
                ? 'border-red-950 bg-red-200'
                : 'border-slate-900 bg-yellow-200'
            }`}
          >
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
              <div>
                <div className="font-display text-2xl font-bold text-slate-900">
                  {isBudgetLow ? '⚠️ TravelMate · Budget Alert' : '✈️ TravelMate'}
                </div>
                <p
                  className={`text-xs sm:text-sm font-bold ${
                    isBudgetLow ? 'text-red-950' : 'text-slate-700'
                  }`}
                >
                  {isBudgetLow
                    ? `Current selection (${selectedDestination.name}) exceeds your budget goal — raise your goal or adjust trip days.`
                    : 'Budget-first worldwide trip planner powered by Google Maps embeds, Open-Meteo, Wikivoyage & Wikipedia.'}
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
                  className={`cartoon-btn px-4 py-1.5 rounded-full text-xs font-extrabold ${
                    isBudgetLow
                      ? 'bg-red-600 text-white'
                      : 'bg-emerald-300 text-slate-900'
                  }`}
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
          />
        </>
      )}

      {/* Toast Notification Pill (centered bottom so it never overlaps buttons) */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.94 }}
            className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[110] cartoon-card-sm rounded-2xl px-4 py-2 text-xs sm:text-sm font-extrabold max-w-[90vw] sm:max-w-md text-center ${
              isBudgetLow
                ? 'bg-red-600 text-white'
                : 'bg-yellow-300 text-slate-900'
            }`}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
