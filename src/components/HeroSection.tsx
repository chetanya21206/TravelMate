import React from 'react';
import { Compass, Sparkles, Wallet, CalendarDays, Bot } from 'lucide-react';
import { TravelMateMascot } from './CartoonArt';
import type { ActiveTab } from './Navbar';
import type { CurrencyConfig } from '../types/travel';
import { formatMoney } from '../utils/currency';

interface HeroSectionProps {
  selectedDestinationName: string;
  tripDays: number;
  targetBudgetPerPerson: number;
  currency: CurrencyConfig;
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  onEditBudget: () => void;
  onOpenMateyAI: (prompt?: string) => void;
}

const STEP_CARDS: {
  id: ActiveTab;
  step: string;
  title: string;
  bg: string;
  icon: typeof Compass;
}[] = [
  { id: 'destinations', step: '1', title: 'Destinations', bg: 'bg-sky-200', icon: Compass },
  { id: 'suggestions', step: '2', title: 'Suggestions', bg: 'bg-violet-200', icon: Sparkles },
  { id: 'budget', step: '3', title: 'Budget', bg: 'bg-emerald-200', icon: Wallet },
  { id: 'itinerary', step: '4', title: 'Itinerary', bg: 'bg-rose-200', icon: CalendarDays },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  selectedDestinationName,
  tripDays,
  targetBudgetPerPerson,
  currency,
  activeTab,
  onChangeTab,
  onEditBudget,
  onOpenMateyAI,
}) => {
  return (
    <section className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 pt-4 pb-2">
      <div className="cartoon-card rounded-3xl bg-gradient-to-r from-sky-100 via-white to-amber-100 px-5 py-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Compact Matey + Headline */}
        <div className="flex items-center gap-3.5">
          <TravelMateMascot className="w-14 h-14 shrink-0" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
                Trips Tailored to Your{' '}
                <button
                  onClick={onEditBudget}
                  className="inline-block bg-yellow-300 hover:bg-yellow-400 border-2 border-slate-900 rounded-xl px-2.5 py-0.5 shadow-[2px_2px_0px_#0f172a] cursor-pointer"
                >
                  {formatMoney(targetBudgetPerPerson, currency)}
                </button>{' '}
                Budget
              </h1>
            </div>
            <div className="text-xs sm:text-sm font-bold text-slate-700 flex flex-wrap items-center gap-2">
              <span>
                <span className="text-rose-500 font-extrabold">Matey says:</span>{' '}
                Planning {tripDays} days in{' '}
                <span className="underline decoration-wavy decoration-sky-500 font-extrabold text-slate-900">
                  {selectedDestinationName}
                </span>
                .
              </span>
              <button
                onClick={() => onOpenMateyAI()}
                className="cartoon-btn bg-yellow-300 hover:bg-yellow-400 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-slate-900 inline-flex items-center gap-1"
              >
                <Bot className="w-3 h-3" />
                Ask Matey AI
              </button>
            </div>
          </div>
        </div>

        {/* Right: Sleek 4-Step Pills (wrap cleanly without truncating labels) */}
        <div className="flex flex-wrap gap-2 shrink-0">
          {STEP_CARDS.map((card) => {
            const Icon = card.icon;
            const isActive = activeTab === card.id;
            return (
              <button
                key={card.id}
                onClick={() => onChangeTab(card.id)}
                className={`cartoon-btn rounded-2xl px-3 py-2 flex items-center gap-1.5 text-left transition-colors ${
                  isActive
                    ? `${card.bg} ring-2 ring-yellow-300`
                    : 'bg-white hover:bg-amber-50'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white border-2 border-slate-900 text-[10px] font-black flex items-center justify-center shrink-0">
                  {card.step}
                </span>
                <span className="font-display font-bold text-xs sm:text-sm text-slate-900 whitespace-nowrap">
                  {card.title}
                </span>
                <Icon className="w-3.5 h-3.5 text-slate-800 shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
