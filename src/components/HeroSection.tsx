import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  SlidersHorizontal,
  Ticket,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { TravelMateMascot } from './CartoonArt';
import type { ActiveTab } from './Navbar';
import type { CurrencyConfig } from '../types/travel';
import { formatMoney } from '../utils/currency';

interface HeroSectionProps {
  selectedDestinationName: string;
  selectedCountry: string;
  tripDays: number;
  travelers: number;
  targetBudgetPerPerson: number;
  totalEstimatedCost: number;
  currency: CurrencyConfig;
  isLowBudget: boolean;
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  onEditBudget: () => void;
  onMatchBudgetToTrip: () => void;
  onOpenBoardingPass: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  selectedDestinationName,
  selectedCountry,
  tripDays,
  travelers,
  targetBudgetPerPerson,
  totalEstimatedCost,
  currency,
  isLowBudget,
  activeTab,
  onChangeTab,
  onEditBudget,
  onMatchBudgetToTrip,
  onOpenBoardingPass,
}) => {
  const totalGroupGoal = targetBudgetPerPerson * travelers;
  const totalGroupEst = totalEstimatedCost * travelers;
  const diff = totalGroupEst - totalGroupGoal;
  const shortfall = Math.max(0, diff);
  const cushion = Math.max(0, -diff);

  return (
    <section className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 pt-4 pb-2">
      <div
        className={`cartoon-card rounded-3xl px-5 py-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors duration-300 ${
          isLowBudget
            ? 'bg-gradient-to-r from-red-200 via-rose-100 to-red-200'
            : 'bg-gradient-to-r from-sky-100 via-white to-emerald-100'
        }`}
      >
        {/* Left: Matey + Live Trip Status or Red Low-Budget Warning */}
        <div className="flex items-start sm:items-center gap-3.5">
          <TravelMateMascot
            className="w-14 h-14 shrink-0"
            isLowBudget={isLowBudget}
          />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {isLowBudget ? (
                <span className="inline-flex items-center gap-1.5 bg-red-600 text-white border-2 border-red-950 rounded-full px-3 py-0.5 text-[11px] font-black uppercase tracking-wide shadow-[2px_2px_0px_#450a0a]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Low Budget Warning · Short by {formatMoney(shortfall, currency)}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 bg-emerald-300 text-slate-900 border-2 border-slate-900 rounded-full px-3 py-0.5 text-[11px] font-black uppercase tracking-wide">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  On-Budget Plan · {formatMoney(cushion, currency)} cushion left
                </span>
              )}
              <span className="inline-flex items-center gap-1 bg-white border-2 border-slate-900 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-slate-800">
                📍 {selectedDestinationName}, {selectedCountry} · {tripDays}d ·{' '}
                {travelers} traveler{travelers > 1 ? 's' : ''}
              </span>
            </div>

            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-tight">
              {isLowBudget ? (
                <>
                  Your{' '}
                  <button
                    onClick={onEditBudget}
                    className="inline-block bg-red-500 text-white hover:bg-red-600 border-2 border-red-950 rounded-xl px-2.5 py-0.5 shadow-[2px_2px_0px_#450a0a] cursor-pointer"
                  >
                    {formatMoney(totalGroupGoal, currency)}
                  </button>{' '}
                  Budget Is Too Low for {selectedDestinationName}!
                </>
              ) : (
                <>
                  Ready for {tripDays} Days in{' '}
                  <span className="underline decoration-wavy decoration-sky-500">
                    {selectedDestinationName}
                  </span>
                </>
              )}
            </h1>

            <p
              className={`text-xs sm:text-sm font-bold ${
                isLowBudget ? 'text-red-950' : 'text-slate-700'
              }`}
            >
              <span
                className={`font-extrabold ${
                  isLowBudget ? 'text-red-700' : 'text-rose-500'
                }`}
              >
                Matey {isLowBudget ? 'warns' : 'says'}:
              </span>{' '}
              {isLowBudget
                ? `${selectedDestinationName} (${tripDays}d · ${travelers} traveler${travelers > 1 ? 's' : ''}) costs ~${formatMoney(totalGroupEst, currency)} (${formatMoney(totalEstimatedCost, currency)}/pp) — ${formatMoney(shortfall, currency)} above your ${formatMoney(totalGroupGoal, currency)} total budget.`
                : `Estimated at ${formatMoney(totalGroupEst, currency)} total${travelers > 1 ? ` (${formatMoney(totalEstimatedCost, currency)}/pp × ${travelers})` : ''} against your ${formatMoney(totalGroupGoal, currency)} budget. Everything fits cleanly!`}
            </p>
          </div>
        </div>

        {/* Right: Quick Budget Fix / Trip Summary Actions (No duplicate nav tabs!) */}
        <div className="flex flex-col sm:items-end gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`cartoon-pill rounded-2xl px-3 py-1.5 text-xs font-extrabold flex items-center gap-2 ${
                isLowBudget
                  ? 'bg-red-600 text-white'
                  : 'bg-white text-slate-900'
              }`}
            >
              <span>Trip Est: {formatMoney(totalGroupEst, currency)}</span>
              <span className="opacity-60">|</span>
              <span>Goal: {formatMoney(totalGroupGoal, currency)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isLowBudget ? (
              <>
                <button
                  onClick={onMatchBudgetToTrip}
                  className="cartoon-btn bg-red-500 hover:bg-red-600 text-white rounded-2xl px-3.5 py-2 text-xs font-extrabold flex items-center gap-1.5"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  Raise Goal to {formatMoney(totalGroupEst, currency)}
                </button>
                {activeTab !== 'budget' ? (
                  <button
                    onClick={() => onChangeTab('budget')}
                    className="cartoon-btn bg-white hover:bg-rose-50 text-red-950 rounded-2xl px-3.5 py-2 text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    Adjust Costs
                  </button>
                ) : (
                  <button
                    onClick={() => onChangeTab('destinations')}
                    className="cartoon-btn bg-white hover:bg-rose-50 text-red-950 rounded-2xl px-3.5 py-2 text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    Cheaper Cities
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  onClick={onEditBudget}
                  className="cartoon-btn bg-yellow-300 hover:bg-yellow-400 text-slate-900 rounded-2xl px-3.5 py-2 text-xs font-extrabold flex items-center gap-1.5"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Change Budget
                </button>
                <button
                  onClick={onOpenBoardingPass}
                  className="cartoon-btn bg-emerald-300 hover:bg-emerald-400 text-slate-900 rounded-2xl px-3.5 py-2 text-xs font-extrabold flex items-center gap-1.5"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  Boarding Pass
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
