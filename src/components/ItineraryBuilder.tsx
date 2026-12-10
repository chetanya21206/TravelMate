import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Check,
  Sparkles,
  Ticket,
  Wand2,
  MapPin,
  ExternalLink,
  Bot,
  AlertTriangle,
  Shuffle,
} from 'lucide-react';
import type {
  CurrencyConfig,
  Destination,
  ItineraryItem,
  MustDoSpot,
  TimeOfDay,
} from '../types/travel';
import { formatMoney } from '../utils/currency';
import {
  analyzeItineraryCapacity,
  findScheduledSpotItem,
  pickBestDayAndSlot,
} from '../utils/itineraryScheduler';
import { InteractiveCityMap } from './InteractiveCityMap';

interface ItineraryBuilderProps {
  destination: Destination;
  tripDays: number;
  itinerary: ItineraryItem[];
  currency: CurrencyConfig;
  onAddDay: () => void;
  onAddItem: (item: Omit<ItineraryItem, 'id'>) => void;
  onToggleSpot: (spot: MustDoSpot, dest: Destination) => void;
  onRebalanceItinerary: () => void;
  onToggleBooked: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onMoveItem: (id: string, dir: 'up' | 'down') => void;
  onAutoFillItinerary: () => void;
  onOpenBoardingPass: () => void;
  onAskMateyAI: (prompt?: string) => void;
}

const EMOJI_CHOICES = ['📍', '🍜', '☕', '🏛️', '🏖️', '🚂', '🎒', '📸'];

const TIME_BADGE: Record<TimeOfDay, { label: string; bg: string }> = {
  Morning: { label: '🌅 Morning', bg: 'bg-amber-200' },
  Afternoon: { label: '☀️ Afternoon', bg: 'bg-sky-200' },
  Evening: { label: '🌙 Evening', bg: 'bg-violet-200' },
};

export const ItineraryBuilder: React.FC<ItineraryBuilderProps> = ({
  destination,
  tripDays,
  itinerary,
  currency,
  onAddDay,
  onAddItem,
  onToggleSpot,
  onRebalanceItinerary,
  onToggleBooked,
  onDeleteItem,
  onMoveItem,
  onAutoFillItinerary,
  onOpenBoardingPass,
  onAskMateyAI,
}) => {
  const [activeDay, setActiveDay] = useState(1);
  const currentDay = Math.min(activeDay, tripDays);

  const [title, setTitle] = useState('');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('Morning');
  const [cost, setCost] = useState<string>('');
  const [emoji, setEmoji] = useState('📍');

  const capacity = useMemo(
    () => analyzeItineraryCapacity(itinerary, tripDays),
    [itinerary, tripDays]
  );

  const dayItems = useMemo(
    () => itinerary.filter((item) => item.day === currentDay),
    [itinerary, currentDay]
  );

  const dayTotal = useMemo(
    () => dayItems.reduce((sum, item) => sum + item.cost, 0),
    [dayItems]
  );

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const rawNativeCost = Math.max(0, Number(cost) || 0);
    const usdCost = rawNativeCost / Math.max(0.01, currency.rateFromUSD);
    onAddItem({
      day: currentDay,
      title: title.trim(),
      timeOfDay,
      duration: '2 hrs',
      cost: usdCost,
      category: 'Sightseeing',
      emoji,
      booked: false,
    });
    setTitle('');
    setCost('');
  };

  const handleQuickAddSpot = (spot: MustDoSpot) => {
    onToggleSpot(spot, destination);
  };

  const smartPlacementPreview = useMemo(
    () => pickBestDayAndSlot(itinerary, tripDays, timeOfDay, '2 hrs'),
    [itinerary, tripDays, timeOfDay]
  );

  return (
    <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Day-by-Day Itinerary — {destination.name}
          </h2>
          <p className="text-sm font-semibold text-slate-600">
            Organize your stops by day, check off bookings, and view your Boarding Pass.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() =>
              onAskMateyAI(
                `Suggest practical day-by-day Morning, Afternoon, and Evening stops for ${tripDays} days in ${destination.name} with local prices.`
              )
            }
            className="cartoon-btn bg-sky-200 hover:bg-sky-300 px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
          >
            <Bot className="w-4 h-4" />
            Ask Matey AI
          </button>
          <button
            onClick={onRebalanceItinerary}
            className="cartoon-btn bg-emerald-200 hover:bg-emerald-300 px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
          >
            <Shuffle className="w-4 h-4" />
            Smart Divide ({tripDays}d)
          </button>
          <button
            onClick={onAutoFillItinerary}
            className="cartoon-btn bg-violet-200 hover:bg-violet-300 px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
          >
            <Wand2 className="w-4 h-4" />
            Auto-Fill Plan
          </button>
          <button
            onClick={onOpenBoardingPass}
            className="cartoon-btn bg-yellow-300 hover:bg-yellow-400 px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
          >
            <Ticket className="w-4 h-4" />
            View Boarding Pass ✈️
          </button>
        </div>
      </div>

      {/* Schedule Capacity Banner / Over-Capacity Warning */}
      {capacity.isOverCapacity ? (
        <div className="bg-rose-100 border-3 border-slate-900 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs sm:text-sm font-extrabold text-slate-900">
            <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
            <span>
              Schedule Over Capacity: {capacity.totalStops} activities (~
              {capacity.totalHours} hrs) exceed comfortable completion in {tripDays}{' '}
              days (max {capacity.maxComfortableStops} stops /{' '}
              {capacity.maxComfortableHours} hrs). Recommend{' '}
              {capacity.recommendedMinDays} days or removing{' '}
              {Math.max(1, capacity.excessStops)} activity.
            </span>
          </div>
          {tripDays < 14 && (
            <button
              onClick={onAddDay}
              className="cartoon-btn bg-yellow-300 hover:bg-yellow-400 px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Add Day ({tripDays + 1}d)
            </button>
          )}
        </div>
      ) : (
        <div className="bg-emerald-50 border-2 border-slate-900 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-slate-800">
          <span>
            ✅ Comfortable Pace: {capacity.totalStops}/{capacity.maxComfortableStops}{' '}
            activities (~{capacity.totalHours}h / {capacity.maxComfortableHours}h max) across{' '}
            {tripDays} days
          </span>
          <span className="text-sky-700">
            Next open slot: Day {smartPlacementPreview.day} ·{' '}
            {smartPlacementPreview.timeOfDay}
          </span>
        </div>
      )}

      {/* Day Tabs */}
      <div className="flex flex-wrap items-center gap-2.5">
        {Array.from({ length: tripDays }).map((_, idx) => {
          const dayNum = idx + 1;
          const count = itinerary.filter((i) => i.day === dayNum).length;
          const active = currentDay === dayNum;
          return (
            <motion.button
              key={dayNum}
              whileTap={{ scale: 0.94 }}
              onClick={() => setActiveDay(dayNum)}
              className={`cartoon-btn px-4 py-2 rounded-2xl text-sm font-extrabold flex items-center gap-2 ${
                active ? 'bg-sky-300' : 'bg-white hover:bg-sky-50'
              }`}
            >
              <span>Day {dayNum}</span>
              <span className="bg-white border-2 border-slate-900 rounded-full px-2 py-0.5 text-[11px]">
                {count}
              </span>
            </motion.button>
          );
        })}

        {tripDays < 14 && (
          <button
            onClick={() => {
              onAddDay();
              setActiveDay(tripDays + 1);
            }}
            className="cartoon-btn bg-emerald-200 hover:bg-emerald-300 px-3.5 py-2 rounded-2xl text-sm font-extrabold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" /> Add Day
          </button>
        )}
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Day Timeline */}
        <div className="lg:col-span-7 cartoon-card rounded-[2rem] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b-2 border-dashed border-slate-300">
            <h3 className="font-display text-2xl font-bold text-slate-900">
              Day {currentDay} Schedule
            </h3>
            <span className="cartoon-pill bg-amber-200 px-3.5 py-1 rounded-full text-xs font-extrabold">
              Day Total: {formatMoney(dayTotal, currency)}
            </span>
          </div>

          {dayItems.length === 0 ? (
            <div className="bg-sky-50 border-2 border-dashed border-slate-900 rounded-3xl p-8 text-center space-y-2">
              <div className="text-4xl">🗺️</div>
              <h4 className="font-display text-xl font-bold text-slate-900">
                Day {currentDay} is open!
              </h4>
              <p className="text-sm font-semibold text-slate-600">
                Add a stop on the right or tap a highlight below.
              </p>
            </div>
          ) : (
            <div className="relative space-y-4 pl-5 sm:pl-7">
              <div
                aria-hidden="true"
                className="absolute left-2.5 sm:left-3.5 top-4 bottom-4 w-0.5 border-l-3 border-dashed border-slate-900/40"
              />

              <AnimatePresence>
                {dayItems.map((item, idx) => {
                  const tBadge = TIME_BADGE[item.timeOfDay];
                  return (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, x: -14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                      className={`relative cartoon-card-sm rounded-2xl p-4 transition-colors ${
                        item.booked ? 'bg-emerald-50' : 'bg-amber-50/70'
                      }`}
                    >
                      <div className="absolute -left-[22px] sm:-left-[28px] top-6 w-5 h-5 rounded-full bg-yellow-300 border-2.5 border-slate-900 flex items-center justify-center text-[10px] font-black">
                        {idx + 1}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xl">{item.emoji}</span>
                            <h4 className="font-display text-lg font-bold text-slate-900">
                              {item.title}
                            </h4>
                            {item.booked && (
                              <span className="bg-emerald-300 border-2 border-slate-900 rounded-full px-2 py-0.5 text-[10px] font-black uppercase">
                                Booked ✓
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                            <span
                              className={`${tBadge.bg} border-2 border-slate-900 rounded-full px-2.5 py-0.5`}
                            >
                              {tBadge.label}
                            </span>
                            <span className="bg-white border-2 border-slate-900 rounded-full px-2.5 py-0.5">
                              {item.cost === 0
                                ? 'FREE'
                                : formatMoney(item.cost, currency)}
                            </span>
                            {item.officialTicket && (
                              <span className="bg-sky-50 border border-slate-900 rounded-full px-2.5 py-0.5 text-[11px] text-sky-800">
                                🎫 {item.officialTicket}
                              </span>
                            )}
                            <a
                              href={
                                item.mapsUrl ||
                                `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                  `${item.title}, ${destination.name}, ${destination.country}`
                                )}`
                              }
                              target="_blank"
                              rel="noreferrer"
                              className="bg-white border border-slate-900 rounded-full px-2.5 py-0.5 text-[11px] text-rose-600 hover:underline inline-flex items-center gap-1"
                            >
                              <MapPin className="w-3 h-3" /> Map
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            aria-label="Move activity up"
                            disabled={idx === 0}
                            onClick={() => onMoveItem(item.id, 'up')}
                            className="cartoon-btn bg-white w-8 h-8 rounded-xl flex items-center justify-center"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            aria-label="Move activity down"
                            disabled={idx === dayItems.length - 1}
                            onClick={() => onMoveItem(item.id, 'down')}
                            className="cartoon-btn bg-white w-8 h-8 rounded-xl flex items-center justify-center"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            aria-label="Toggle booked"
                            onClick={() => onToggleBooked(item.id)}
                            className={`cartoon-btn w-8 h-8 rounded-xl flex items-center justify-center ${
                              item.booked ? 'bg-emerald-300' : 'bg-white'
                            }`}
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            aria-label="Delete activity"
                            onClick={() => onDeleteItem(item.id)}
                            className="cartoon-btn bg-rose-200 hover:bg-rose-300 w-8 h-8 rounded-xl flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Right: Simple Add Form + Quick Highlights */}
        <div className="lg:col-span-5 space-y-5">
          <form
            onSubmit={handleAddCustom}
            className="cartoon-card rounded-[2rem] bg-sky-100 p-5 space-y-3.5"
          >
            <h3 className="font-display text-xl font-bold text-slate-900">
              ➕ Add Stop to Day {currentDay}
            </h3>

            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Activity name (e.g. Sunset Boat Ride)"
              className="cartoon-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-bold"
            />

            <div className="flex flex-wrap gap-1.5">
              {EMOJI_CHOICES.map((em) => (
                <button
                  type="button"
                  key={em}
                  onClick={() => setEmoji(em)}
                  className={`w-9 h-9 rounded-xl border-2 border-slate-900 text-lg flex items-center justify-center cursor-pointer ${
                    emoji === em
                      ? 'bg-yellow-300 scale-105'
                      : 'bg-white hover:bg-amber-50'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <select
                aria-label="Time of day"
                value={timeOfDay}
                onChange={(e) => setTimeOfDay(e.target.value as TimeOfDay)}
                className="cartoon-input w-full rounded-2xl px-3 py-2 text-xs font-extrabold"
              >
                <option value="Morning">🌅 Morning</option>
                <option value="Afternoon">☀️ Afternoon</option>
                <option value="Evening">🌙 Evening</option>
              </select>

              <input
                aria-label={`Estimated cost in ${currency.code}`}
                type="number"
                min={0}
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder={`Cost (${currency.symbol})`}
                className="cartoon-input w-full rounded-2xl px-3.5 py-2 text-sm font-bold"
              />
            </div>

            <button
              type="submit"
              className="cartoon-btn bg-yellow-300 hover:bg-yellow-400 w-full py-2.5 rounded-2xl font-display font-bold text-base flex items-center justify-center gap-1.5"
            >
              <Plus className="w-5 h-5" />
              Add to Day {currentDay}
            </button>
          </form>

          <div className="cartoon-card-sm rounded-3xl bg-white p-5 space-y-3">
            <h4 className="font-display text-lg font-bold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-rose-500" />
              Major Activities & Tickets ({destination.name})
            </h4>
            <div className="space-y-2">
              {destination.mustDo.map((spot) => {
                const scheduled = findScheduledSpotItem(itinerary, spot);
                return (
                  <div
                    key={spot.id}
                    className={`border-2 border-slate-900 rounded-2xl p-2.5 flex items-center justify-between gap-2 ${
                      spot.isMajorActivity ? 'bg-amber-100/80' : 'bg-amber-50/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate flex items-center gap-1.5">
                        <span>{spot.emoji}</span>
                        <span className="truncate">{spot.title}</span>
                      </div>
                      <div className="text-[11px] font-bold text-sky-800 truncate">
                        🎫 {spot.officialTicket} ·{' '}
                        {spot.cost === null
                          ? 'Gate Info'
                          : spot.cost === 0
                          ? 'FREE'
                          : formatMoney(spot.cost, currency)}
                      </div>
                    </div>
                    <button
                      onClick={() => handleQuickAddSpot(spot)}
                      className={`cartoon-btn px-2.5 py-1 rounded-xl text-xs font-extrabold shrink-0 ${
                        scheduled
                          ? 'bg-amber-200 hover:bg-rose-200'
                          : 'bg-emerald-300 hover:bg-emerald-400'
                      }`}
                    >
                      {scheduled ? `Day ${scheduled.day} ✓` : '+ Smart Add'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Native Interactive Map for Itinerary */}
          <InteractiveCityMap
            cityName={destination.name}
            country={destination.country}
            lat={destination.coordinates.lat}
            lon={destination.coordinates.lon}
            liveWeather={destination.liveWeather}
            heightClass="h-48"
          />
        </div>
      </div>
    </section>
  );
};
