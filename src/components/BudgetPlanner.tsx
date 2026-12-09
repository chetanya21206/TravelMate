import React from 'react';
import { motion } from 'framer-motion';
import {
  Minus,
  Plus,
  RefreshCw,
  Wallet,
  PiggyBank,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import type {
  BudgetBreakdown,
  CurrencyConfig,
  Destination,
} from '../types/travel';
import { formatMoney, getEffectiveFlightEstimate } from '../utils/currency';

interface BudgetPlannerProps {
  destination: Destination;
  tripDays: number;
  travelers: number;
  targetBudgetPerPerson: number;
  budget: BudgetBreakdown;
  itineraryTotalPerPerson: number;
  includeFlightsInBudget: boolean;
  currency: CurrencyConfig;
  onChangeDays: (days: number) => void;
  onChangeTravelers: (n: number) => void;
  onChangeTargetBudget: (val: number) => void;
  onToggleIncludeFlights: (checked: boolean) => void;
  onChangeBudgetField: (field: keyof BudgetBreakdown, val: number) => void;
  onSyncItineraryToBudget: () => void;
  onResetBudgetToEstimate: () => void;
  onNextStep: () => void;
}

const CATEGORY_META: {
  key: keyof BudgetBreakdown;
  label: string;
  emoji: string;
  color: string;
  hex: string;
  max: number;
}[] = [
  {
    key: 'flights',
    label: 'Flights & Transit',
    emoji: '✈️',
    color: 'bg-sky-300',
    hex: '#38BDF8',
    max: 1800,
  },
  {
    key: 'accommodation',
    label: 'Stays & Hotels',
    emoji: '🏨',
    color: 'bg-violet-300',
    hex: '#A78BFA',
    max: 2000,
  },
  {
    key: 'food',
    label: 'Food & Treats',
    emoji: '🍜',
    color: 'bg-rose-300',
    hex: '#FB7185',
    max: 1200,
  },
  {
    key: 'activities',
    label: 'Activities & Fun',
    emoji: '🎟️',
    color: 'bg-emerald-300',
    hex: '#4ADE80',
    max: 1200,
  },
  {
    key: 'shoppingBuffer',
    label: 'Souvenirs & Buffer',
    emoji: '🛍️',
    color: 'bg-amber-300',
    hex: '#FACC15',
    max: 800,
  },
];

export const BudgetPlanner: React.FC<BudgetPlannerProps> = ({
  destination,
  tripDays,
  travelers,
  targetBudgetPerPerson,
  budget,
  itineraryTotalPerPerson,
  includeFlightsInBudget,
  currency,
  onChangeDays,
  onChangeTravelers,
  onChangeTargetBudget,
  onToggleIncludeFlights,
  onChangeBudgetField,
  onSyncItineraryToBudget,
  onResetBudgetToEstimate,
  onNextStep,
}) => {
  const effectiveFlightEst = getEffectiveFlightEstimate(
    destination,
    currency.code
  );
  const totalPerPerson =
    budget.flights +
    budget.accommodation +
    budget.food +
    budget.activities +
    budget.shoppingBuffer;

  const groupTotal = totalPerPerson * travelers;
  const perDayPerPerson = Math.round(totalPerPerson / Math.max(1, tripDays));
  const diff = targetBudgetPerPerson - totalPerPerson;
  const pct = Math.min(
    100,
    Math.round((totalPerPerson / Math.max(1, targetBudgetPerPerson)) * 100)
  );
  const isOver = totalPerPerson > targetBudgetPerPerson;

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Budget Planner — {destination.name}
          </h2>
          <p className="text-sm font-semibold text-slate-600">
            Adjust travelers, days, and categories to keep your trip comfortably on track.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={onSyncItineraryToBudget}
            className="cartoon-btn bg-sky-200 hover:bg-sky-300 px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            Match Itinerary ({formatMoney(itineraryTotalPerPerson, currency)})
          </button>
          <button
            onClick={onResetBudgetToEstimate}
            className="cartoon-btn bg-white hover:bg-amber-100 px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold"
          >
            Reset Estimates
          </button>
        </div>
      </div>

      {/* Low Budget Red Alert Card */}
      {isOver && (
        <div className="cartoon-card rounded-3xl bg-gradient-to-r from-red-200 via-rose-100 to-red-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-600 text-white border-2 border-red-950 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-red-950">
                Budget Warning: Short by{' '}
                {formatMoney(Math.abs(diff) * travelers, currency)} total
                {travelers > 1
                  ? ` (${formatMoney(Math.abs(diff), currency)}/pp)`
                  : ''}
              </h3>
              <p className="text-xs sm:text-sm font-bold text-red-900">
                Your planned trip to {destination.name} (
                {formatMoney(groupTotal, currency)} total) exceeds your{' '}
                {formatMoney(targetBudgetPerPerson * travelers, currency)} goal
                {travelers > 1 ? ` for ${travelers} travelers` : ''}. Reduce days, trim sliders below, or raise your goal.
              </p>
            </div>
          </div>
          <button
            onClick={() => onChangeTargetBudget(totalPerPerson)}
            className="cartoon-btn bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold shrink-0"
          >
            Match Goal ({formatMoney(groupTotal, currency)})
          </button>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Controls & Sliders */}
        <div className="lg:col-span-7 cartoon-card rounded-[2rem] bg-white p-5 sm:p-6 space-y-5">
          {/* Real Local Expense Baseline Strip */}
          <div className="bg-amber-50 border-2 border-slate-900 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
            <span>
              ✈️ Flight: ~{formatMoney(effectiveFlightEst, currency)}{' '}
              {includeFlightsInBudget || budget.flights > 0
                ? '(included)'
                : '(optional)'}{' '}
              · 🏨 Stay:{' '}
              {formatMoney(destination.realExpenses.stayPerNight, currency)}/nt ·
              🍜 Meals:{' '}
              {formatMoney(destination.realExpenses.mealsPerDay, currency)}/day ·
              🚇 Transit:{' '}
              {formatMoney(destination.realExpenses.transitPerDay, currency)}/day
            </span>
            <span className="bg-white border border-slate-900 rounded-full px-2.5 py-0.5 text-[11px] text-sky-700">
              {destination.realExpenses.localCurrencyNote}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-sky-50 border-2 border-slate-900 rounded-2xl p-3.5">
              <div className="text-xs font-extrabold uppercase text-slate-600 mb-2">
                🗓️ Days
              </div>
              <div className="flex items-center justify-between">
                <button
                  aria-label="Decrease days"
                  onClick={() => onChangeDays(Math.max(2, tripDays - 1))}
                  className="cartoon-btn bg-white w-8 h-8 rounded-xl flex items-center justify-center"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-display text-2xl font-bold text-slate-900">
                  {tripDays}d
                </span>
                <button
                  aria-label="Increase days"
                  onClick={() => onChangeDays(Math.min(14, tripDays + 1))}
                  className="cartoon-btn bg-white w-8 h-8 rounded-xl flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-rose-50 border-2 border-slate-900 rounded-2xl p-3.5">
              <div className="text-xs font-extrabold uppercase text-slate-600 mb-2">
                👥 Travelers
              </div>
              <div className="flex items-center justify-between">
                <button
                  aria-label="Decrease travelers"
                  onClick={() => onChangeTravelers(Math.max(1, travelers - 1))}
                  className="cartoon-btn bg-white w-8 h-8 rounded-xl flex items-center justify-center"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-display text-2xl font-bold text-slate-900">
                  {travelers}
                </span>
                <button
                  aria-label="Increase travelers"
                  onClick={() => onChangeTravelers(Math.min(8, travelers + 1))}
                  className="cartoon-btn bg-white w-8 h-8 rounded-xl flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-yellow-50 border-2 border-slate-900 rounded-2xl p-3.5">
              <div className="text-xs font-extrabold uppercase text-slate-600 mb-1">
                🎯 Goal / Person
              </div>
              <div className="font-display text-2xl font-bold text-slate-900">
                {formatMoney(targetBudgetPerPerson, currency)}
              </div>
              <input
                aria-label="Target budget per person"
                type="range"
                min={100}
                max={6000}
                step={25}
                value={targetBudgetPerPerson}
                onChange={(e) => onChangeTargetBudget(Number(e.target.value))}
                className="cartoon-slider w-full mt-1"
              />
            </div>
          </div>

          {/* Health Gauge */}
          <div className="bg-slate-50 border-2 border-slate-900 rounded-2xl p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display font-bold text-base flex items-center gap-2">
                <Wallet className="w-4 h-4" />
                Budget Meter ({travelers > 1 ? `${travelers} Travelers Total` : 'Per Person'})
              </span>
              <span
                className={`cartoon-pill px-3 py-0.5 rounded-full text-xs font-extrabold flex items-center gap-1 ${
                  isOver
                    ? 'bg-rose-300 text-slate-900'
                    : 'bg-emerald-300 text-slate-900'
                }`}
              >
                {isOver ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Over by {formatMoney(Math.abs(diff) * travelers, currency)}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {formatMoney(diff * travelers, currency)} cushion left!
                  </>
                )}
              </span>
            </div>

            <div className="w-full h-6 bg-white border-2.5 border-slate-900 rounded-full overflow-hidden p-0.5">
              <motion.div
                className={`h-full rounded-full border-r-2 border-slate-900 ${
                  isOver
                    ? 'bg-rose-400'
                    : pct > 85
                    ? 'bg-amber-300'
                    : 'bg-emerald-400'
                }`}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 18 }}
              />
            </div>

            <div className="flex justify-between text-xs font-extrabold text-slate-600">
              <span>
                Planned: {formatMoney(groupTotal, currency)}
                {travelers > 1
                  ? ` (${formatMoney(totalPerPerson, currency)}/pp)`
                  : ''}
              </span>
              <span>
                Goal: {formatMoney(targetBudgetPerPerson * travelers, currency)}
                {travelers > 1
                  ? ` (${formatMoney(targetBudgetPerPerson, currency)}/pp)`
                  : ''}
              </span>
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-4">
            {CATEGORY_META.map((cat) => {
              const value = budget[cat.key];
              const isFlightsRow = cat.key === 'flights';
              return (
                <div key={cat.key} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-extrabold">
                    <div className="flex flex-wrap items-center gap-2 text-slate-900">
                      <span
                        className={`${cat.color} border-2 border-slate-900 rounded-lg w-7 h-7 flex items-center justify-center text-sm`}
                      >
                        {cat.emoji}
                      </span>
                      <span>{cat.label}</span>
                      {isFlightsRow && (
                        <label className="inline-flex items-center gap-1.5 bg-sky-50 hover:bg-sky-100 border-2 border-slate-900 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={includeFlightsInBudget || value > 0}
                            onChange={(e) =>
                              onToggleIncludeFlights(e.target.checked)
                            }
                            className="w-3.5 h-3.5 accent-sky-600 cursor-pointer"
                          />
                          <span>
                            {includeFlightsInBudget || value > 0
                              ? 'Included in budget'
                              : `Add flight (~${formatMoney(effectiveFlightEst, currency)})`}
                          </span>
                        </label>
                      )}
                    </div>
                    <span className="bg-white border-2 border-slate-900 rounded-xl px-2.5 py-0.5 text-xs">
                      {isFlightsRow && value === 0
                        ? `${formatMoney(0, currency)} (Not added)`
                        : formatMoney(value, currency)}
                    </span>
                  </div>
                  <input
                    aria-label={cat.label}
                    type="range"
                    min={0}
                    max={cat.max}
                    step={10}
                    value={value}
                    onChange={(e) =>
                      onChangeBudgetField(cat.key, Number(e.target.value))
                    }
                    className="cartoon-slider w-full"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Donut Breakdown & Savings Tips */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="cartoon-card rounded-[2rem] bg-gradient-to-b from-amber-50 to-white p-6 flex flex-col items-center">
            <h3 className="font-display text-xl font-bold text-slate-900 mb-3 self-start">
              Spending Breakdown
            </h3>

            <div className="relative w-48 h-48 flex items-center justify-center my-2">
              <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="26"
                />
                {CATEGORY_META.map((cat) => {
                  const value = budget[cat.key];
                  const ratio =
                    totalPerPerson > 0 ? value / totalPerPerson : 0;
                  const segmentLength = ratio * circumference;
                  const dashOffset = -runningOffset;
                  runningOffset += segmentLength;

                  return (
                    <motion.circle
                      key={cat.key}
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="none"
                      stroke={cat.hex}
                      strokeWidth="26"
                      strokeDasharray={`${segmentLength} ${circumference}`}
                      animate={{ strokeDashoffset: dashOffset }}
                      transition={{ duration: 0.4, ease: 'easeOut' }}
                    />
                  );
                })}
                <circle
                  cx="90"
                  cy="90"
                  r={radius - 13}
                  fill="#FFFFFF"
                  stroke="#0F172A"
                  strokeWidth="3"
                />
                <circle
                  cx="90"
                  cy="90"
                  r={radius + 13}
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="3"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-[11px] font-extrabold uppercase text-slate-500">
                  Per Person
                </span>
                <span className="font-display text-2xl font-bold text-slate-900">
                  {formatMoney(totalPerPerson, currency)}
                </span>
                <span className="text-[11px] font-extrabold text-sky-600">
                  {formatMoney(perDayPerPerson, currency)}/day
                </span>
              </div>
            </div>

            <div className="w-full bg-yellow-200 border-2 border-slate-900 rounded-2xl p-3.5 mt-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-extrabold uppercase text-slate-700">
                  Group Total ({travelers} traveler{travelers > 1 ? 's' : ''})
                </div>
                <div className="font-display text-2xl font-bold text-slate-900">
                  {formatMoney(groupTotal, currency)}
                </div>
              </div>
              <span className="text-3xl">🧳</span>
            </div>

            <div className="w-full grid grid-cols-2 gap-2 mt-4">
              {CATEGORY_META.map((cat) => {
                const share =
                  totalPerPerson > 0
                    ? Math.round((budget[cat.key] / totalPerPerson) * 100)
                    : 0;
                return (
                  <div
                    key={cat.key}
                    className="flex items-center justify-between bg-white border-2 border-slate-900 rounded-xl px-2.5 py-1.5 text-xs font-extrabold"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <span
                        className="w-3 h-3 rounded-full border border-slate-900 shrink-0"
                        style={{ backgroundColor: cat.hex }}
                      />
                      {cat.emoji} {cat.label.split(' ')[0]}
                    </span>
                    <span className="text-slate-600">{share}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="cartoon-card-sm rounded-3xl bg-emerald-100 p-5 space-y-2.5">
            <h4 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <PiggyBank className="w-5 h-5" />
              {destination.name} Money Tips
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm font-bold text-slate-800">
              {destination.moneySavingTips.map((tip) => (
                <li
                  key={tip}
                  className="bg-white/85 border-2 border-slate-900 rounded-xl p-2.5"
                >
                  💡 {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Next Step */}
      <div className="flex justify-end">
        <button
          onClick={onNextStep}
          className="cartoon-btn bg-rose-300 hover:bg-rose-400 px-6 py-3 rounded-2xl font-display font-bold text-base flex items-center gap-2"
        >
          Next: Build Day Itinerary
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
};
