import React from 'react';
import { motion } from 'framer-motion';
import {
  Compass,
  Sparkles,
  Wallet,
  CalendarDays,
  Ticket,
  SlidersHorizontal,
  Settings,
  AlertTriangle,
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
  onOpenSettings: () => void;
}

const TABS: {
  id: ActiveTab;
  step: string;
  label: string;
  icon: typeof Compass;
  color: string;
}[] = [
  { id: 'destinations', step: '1', label: 'Destinations', icon: Compass, color: 'bg-sky-300' },
  { id: 'suggestions', step: '2', label: 'Suggestions', icon: Sparkles, color: 'bg-violet-300' },
  { id: 'budget', step: '3', label: 'Budget', icon: Wallet, color: 'bg-emerald-300' },
  { id: 'itinerary', step: '4', label: 'Itinerary', icon: CalendarDays, color: 'bg-rose-300' },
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
  onOpenSettings,
}) => {
  const isOverBudget = totalEstimatedCost > targetBudgetPerPerson;
  return (
    <header className="sticky top-2 z-40 mx-auto w-full max-w-7xl px-2.5 sm:px-6 pt-2">
      <div className="cartoon-card rounded-2xl sm:rounded-3xl bg-white px-3 py-2 sm:px-4 sm:py-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap xl:flex-nowrap min-w-0">
          {/* Brand Logo */}
          <button
            onClick={() => onChangeTab('destinations')}
            className="flex items-center gap-2 text-left cursor-pointer shrink-0"
          >
            <motion.div
              whileHover={{ rotate: [0, -12, 12, 0], scale: 1.06 }}
              transition={{ duration: 0.4 }}
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-yellow-300 border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] sm:shadow-[3px_3px_0px_#0f172a] flex items-center justify-center text-base sm:text-xl"
            >
              ✈️
            </motion.div>
            <div>
              <span className="font-display text-lg sm:text-2xl font-bold tracking-tight text-slate-900 leading-none block">
                Travel<span className="text-sky-500">Mate</span>
              </span>
              <span className="hidden sm:block text-[10px] font-extrabold uppercase tracking-wider text-rose-500">
                Smart Trip Studio
              </span>
            </div>
          </button>

          {/* Desktop 4-Step Navigation (inline on xl >= 1280px; docked below on < xl to prevent crowding) */}
          <nav className="hidden xl:flex items-center gap-1 shrink-0">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onChangeTab(tab.id)}
                  className={`cartoon-btn px-2.5 py-1.5 rounded-full text-xs font-extrabold text-slate-900 flex items-center gap-1 whitespace-nowrap ${
                    isActive ? tab.color : 'bg-white hover:bg-amber-50'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white border border-slate-900 text-[10px] font-black flex items-center justify-center shrink-0">
                    {tab.step}
                  </span>
                  <span>{tab.label}</span>
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                </button>
              );
            })}
          </nav>

          {/* Mobile Row-1 Quick Controls (Currency + Settings) */}
          <div className="flex sm:hidden items-center gap-1.5 shrink-0">
            <select
              aria-label="Select currency mobile"
              value={currency.code}
              onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
              className="cartoon-input rounded-xl px-2 py-1 text-[11px] font-extrabold text-slate-900 cursor-pointer bg-amber-50"
            >
              {currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open theme and display settings"
              className="cartoon-btn bg-white hover:bg-amber-100 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-slate-900"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Right Controls: Desktop single row / Mobile second 2-column row */}
          <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-1.5 min-w-0">
            <button
              onClick={onEditBudget}
              title="Change starting trip budget or flight setting"
              className="cartoon-btn bg-amber-100 hover:bg-yellow-200 px-2.5 sm:px-3 py-1.5 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-extrabold text-slate-900 flex items-center justify-center gap-1 min-w-0 truncate"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Goal: {formatMoney(targetBudgetPerPerson, currency)}</span>
            </button>

            <select
              aria-label="Select currency"
              value={currency.code}
              onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
              className="hidden sm:block cartoon-input rounded-2xl px-2.5 py-1.5 text-xs font-extrabold text-slate-900 cursor-pointer bg-amber-50 shrink-0 whitespace-nowrap min-w-[82px]"
            >
              {currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open theme settings"
              title="Theme & Display Settings"
              className="hidden sm:flex cartoon-btn bg-white hover:bg-amber-100 w-8 h-8 rounded-xl items-center justify-center shrink-0 text-slate-900"
            >
              <Settings className="w-4 h-4" />
            </button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={onOpenBoardingPass}
              className={`cartoon-btn px-2 sm:px-2.5 py-1.5 rounded-xl sm:rounded-2xl flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-extrabold text-slate-900 min-w-0 max-w-full ${
                isOverBudget
                  ? 'bg-rose-300 hover:bg-rose-400'
                  : 'bg-emerald-300 hover:bg-emerald-400'
              }`}
            >
              {isOverBudget ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-900" />
              ) : (
                <Ticket className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="hidden sm:inline max-w-[92px] truncate">
                {selectedDestination.name}
              </span>
              <span className="bg-white border-2 border-slate-900 rounded-lg sm:rounded-xl px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] shrink-0 whitespace-nowrap">
                {tripDays}d · {formatMoney(totalEstimatedCost, currency)}
                {isOverBudget ? ' · Over' : ''}
              </span>
            </motion.button>
          </div>
        </div>

        {/* Integrated Mobile / Tablet 4-Column Tab Bar (Zero horizontal clipping!) */}
        <div className="grid xl:hidden grid-cols-4 gap-1.5 mt-2 pt-2 border-t-2 border-dashed border-slate-200">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`cartoon-btn px-1 py-1.5 rounded-xl text-[10px] sm:text-xs font-extrabold text-slate-900 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 min-w-0 ${
                  isActive ? tab.color : 'bg-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
