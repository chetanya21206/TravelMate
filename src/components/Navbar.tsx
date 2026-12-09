import React from 'react';
import { motion } from 'framer-motion';
import {
  Compass,
  Sparkles,
  Wallet,
  CalendarDays,
  Ticket,
  SlidersHorizontal,
} from 'lucide-react';
import type { CurrencyCode, CurrencyConfig, Destination } from '../types/travel';
import { formatMoney } from '../utils/currency';

export type ActiveTab = 'destinations' | 'suggestions' | 'budget' | 'itinerary';

interface NavbarProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  selectedDestination: Destination;
  tripDays: number;
  targetBudgetPerPerson: number;
  totalEstimatedCost: number;
  currencies: CurrencyConfig[];
  currency: CurrencyConfig;
  onChangeCurrency: (code: CurrencyCode) => void;
  onEditBudget: () => void;
  onOpenBoardingPass: () => void;
}

const TABS: {
  id: ActiveTab;
  label: string;
  icon: typeof Compass;
  color: string;
}[] = [
  { id: 'destinations', label: 'Destinations', icon: Compass, color: 'bg-sky-300' },
  { id: 'suggestions', label: 'Suggestions', icon: Sparkles, color: 'bg-violet-300' },
  { id: 'budget', label: 'Budget', icon: Wallet, color: 'bg-emerald-300' },
  { id: 'itinerary', label: 'Itinerary', icon: CalendarDays, color: 'bg-rose-300' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onChangeTab,
  selectedDestination,
  tripDays,
  targetBudgetPerPerson,
  totalEstimatedCost,
  currencies,
  currency,
  onChangeCurrency,
  onEditBudget,
  onOpenBoardingPass,
}) => {
  return (
    <header className="sticky top-2.5 z-40 mx-auto w-full max-w-7xl px-3 sm:px-6 pt-2.5">
      <div className="cartoon-card rounded-3xl bg-white px-4 py-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap xl:flex-nowrap">
          {/* Brand Logo */}
          <button
            onClick={() => onChangeTab('destinations')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <motion.div
              whileHover={{ rotate: [0, -12, 12, 0], scale: 1.06 }}
              transition={{ duration: 0.4 }}
              className="w-10 h-10 rounded-2xl bg-yellow-300 border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] flex items-center justify-center text-xl"
            >
              ✈️
            </motion.div>
            <div>
              <span className="font-display text-2xl font-bold tracking-tight text-slate-900 leading-none block">
                Travel<span className="text-sky-500">Mate</span>
              </span>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-500">
                Smart Trip Studio
              </span>
            </div>
          </button>

          {/* Desktop 4-Tab Navigation */}
          <nav className="hidden lg:flex items-center gap-1.5">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onChangeTab(tab.id)}
                  className={`cartoon-btn px-3.5 py-1.5 rounded-full text-sm font-extrabold text-slate-900 flex items-center gap-1.5 ${
                    isActive ? tab.color : 'bg-white hover:bg-amber-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Goal + Currency + Ticket */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={onEditBudget}
              title="Change starting trip budget"
              className="cartoon-btn bg-amber-100 hover:bg-yellow-200 px-3 py-1.5 rounded-2xl text-xs font-extrabold text-slate-900 flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Goal: {formatMoney(targetBudgetPerPerson, currency)}</span>
            </button>

            <select
              aria-label="Select currency"
              value={currency.code}
              onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
              className="cartoon-input rounded-2xl px-2.5 py-1.5 text-xs sm:text-sm font-extrabold text-slate-900 cursor-pointer bg-amber-50"
            >
              {currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={onOpenBoardingPass}
              className="cartoon-btn bg-emerald-300 hover:bg-emerald-400 px-3 py-1.5 rounded-2xl flex items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-900"
            >
              <Ticket className="w-4 h-4" />
              <span className="hidden sm:inline">{selectedDestination.name}</span>
              <span className="bg-white border-2 border-slate-900 rounded-xl px-2 py-0.5 text-xs">
                {tripDays}d · {formatMoney(totalEstimatedCost, currency)}
              </span>
            </motion.button>
          </div>
        </div>

        {/* Integrated Mobile / Tablet Tab Row inside white card (no transparent bleed!) */}
        <div className="flex lg:hidden items-center justify-center gap-1.5 mt-2.5 pt-2.5 border-t-2 border-dashed border-slate-200 overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`cartoon-btn px-3 py-1.5 rounded-full text-xs font-extrabold text-slate-900 flex items-center gap-1 shrink-0 ${
                  isActive ? tab.color : 'bg-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
