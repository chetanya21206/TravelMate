import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus, Sparkles, Wallet, ArrowRight, Plane, Train, Settings } from 'lucide-react';
import type {
  CurrencyCode,
  CurrencyConfig,
  DestinationVibe,
} from '../types/travel';
import { TravelMateMascot } from './CartoonArt';

interface BudgetOnboardingProps {
  currencies: CurrencyConfig[];
  initialCurrencyCode: CurrencyCode;
  initialBudgetUSD: number;
  initialDays: number;
  initialTravelers: number;
  initialIncludeFlight: boolean;
  onOpenSettings: () => void;
  onStartPlanning: (params: {
    currencyCode: CurrencyCode;
    budgetPerPersonUSD: number;
    days: number;
    travelers: number;
    preferredVibe: 'All' | DestinationVibe;
    includeFlight: boolean;
  }) => void;
}

const NATIVE_PRESETS: Record<
  CurrencyCode,
  { presets: number[]; min: number; max: number; step: number; defaultVal: number }
> = {
  USD: { presets: [500, 1000, 1500, 2500, 4000], min: 200, max: 6000, step: 50, defaultVal: 1500 },
  EUR: { presets: [450, 900, 1400, 2200, 3500], min: 200, max: 5500, step: 50, defaultVal: 1400 },
  GBP: { presets: [400, 800, 1200, 2000, 3200], min: 150, max: 5000, step: 50, defaultVal: 1200 },
  JPY: { presets: [60000, 120000, 200000, 350000, 550000], min: 25000, max: 900000, step: 5000, defaultVal: 200000 },
  INR: { presets: [15000, 30000, 60000, 120000, 200000], min: 8000, max: 450000, step: 1000, defaultVal: 60000 },
};

const VIBE_OPTIONS: { value: 'All' | DestinationVibe; label: string }[] = [
  { value: 'All', label: '🌍 Any Vibe' },
  { value: 'Budget', label: '💸 Best Value' },
  { value: 'Beach', label: '🏖️ Beach' },
  { value: 'Culture', label: '🏛️ Culture' },
  { value: 'Foodie', label: '🍜 Foodie' },
  { value: 'Adventure', label: '🥾 Adventure' },
  { value: 'Nature', label: '🌿 Nature' },
];

export const BudgetOnboarding: React.FC<BudgetOnboardingProps> = ({
  currencies,
  initialCurrencyCode,
  initialBudgetUSD,
  initialDays,
  initialTravelers,
  initialIncludeFlight,
  onOpenSettings,
  onStartPlanning,
}) => {
  const [currencyCode, setCurrencyCode] =
    useState<CurrencyCode>(initialCurrencyCode);

  const activeCurrency =
    currencies.find((c) => c.code === currencyCode) || currencies[0];
  const nativeCfg = NATIVE_PRESETS[currencyCode];

  // Store budget directly in the selected native currency while typing/sliding to avoid rounding glitches!
  const [nativeAmount, setNativeAmount] = useState<number>(() => {
    const converted = Math.round(
      (initialBudgetUSD * activeCurrency.rateFromUSD) / nativeCfg.step
    ) * nativeCfg.step;
    return Math.min(nativeCfg.max, Math.max(nativeCfg.min, converted));
  });
  const [inputText, setInputText] = useState<string>(() =>
    String(nativeAmount)
  );

  const [days, setDays] = useState<number>(initialDays);
  const [travelers, setTravelers] = useState<number>(initialTravelers);
  const [includeFlight, setIncludeFlight] = useState<boolean>(initialIncludeFlight);
  const [preferredVibe, setPreferredVibe] = useState<'All' | DestinationVibe>(
    'All'
  );

  useEffect(() => {
    setInputText(String(nativeAmount));
  }, [nativeAmount]);

  const handleCurrencySwitch = (nextCode: CurrencyCode) => {
    const cfg = NATIVE_PRESETS[nextCode];
    setCurrencyCode(nextCode);
    setNativeAmount(cfg.defaultVal);
    setInputText(String(cfg.defaultVal));
  };

  const handleTextChange = (raw: string) => {
    const digitsOnly = raw.replace(/[^0-9]/g, '');
    setInputText(digitsOnly);
    if (digitsOnly.length > 0) {
      const parsed = parseInt(digitsOnly, 10);
      if (!Number.isNaN(parsed) && parsed > 0) {
        setNativeAmount(parsed);
      }
    }
  };

  const handleInputBlur = () => {
    const parsed = parseInt(inputText || '0', 10);
    const safeVal = Number.isNaN(parsed) || parsed < 100 ? nativeCfg.defaultVal : parsed;
    setNativeAmount(safeVal);
    setInputText(String(safeVal));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(inputText || '0', 10);
    const finalNative =
      !Number.isNaN(parsed) && parsed > 0 ? parsed : nativeAmount;
    const budgetPerPersonUSD = Math.max(
      50,
      finalNative / Math.max(0.01, activeCurrency.rateFromUSD)
    );
    onStartPlanning({
      currencyCode,
      budgetPerPersonUSD,
      days,
      travelers,
      preferredVibe,
      includeFlight,
    });
  };

  const groupTotalNative = nativeAmount * travelers;

  return (
    <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-3xl"
      >
        <form
          onSubmit={handleSubmit}
          className="cartoon-card rounded-3xl sm:rounded-[2.2rem] bg-white p-4 sm:p-9 space-y-5 sm:space-y-6"
        >
          {/* Top Brand + Mascot Greeting */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-dashed border-slate-300 pb-4 sm:pb-5">
            <div className="flex items-center gap-3">
              <TravelMateMascot className="w-14 h-14 sm:w-16 sm:h-16 shrink-0" />
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 bg-yellow-300 border-2 border-slate-900 rounded-full px-2.5 sm:px-3 py-0.5 text-[10px] sm:text-[11px] font-black uppercase tracking-wider mb-1 whitespace-nowrap">
                  ✈️ Welcome to TravelMate
                </div>
                <h1 className="font-display text-xl sm:text-4xl font-bold text-slate-900 leading-tight">
                  First, What’s Your Trip Budget?
                </h1>
              </div>
            </div>

            {/* Currency Switcher + Settings */}
            <div className="shrink-0 flex items-end gap-2">
              <div>
                <label
                  htmlFor="onboarding-currency"
                  className="text-[11px] font-black uppercase text-slate-500 block mb-1"
                >
                  Currency
                </label>
                <select
                  id="onboarding-currency"
                  value={currencyCode}
                  onChange={(e) =>
                    handleCurrencySwitch(e.target.value as CurrencyCode)
                  }
                  className="cartoon-input rounded-2xl px-3.5 py-2 text-sm font-extrabold text-slate-900 bg-amber-50 cursor-pointer"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Open theme settings"
                title="Theme Settings"
                className="cartoon-btn bg-white hover:bg-amber-100 w-10 h-10 rounded-2xl flex items-center justify-center text-slate-900"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Budget Amount Picker (Clean Native Currency!) */}
          <div className="bg-gradient-to-br from-sky-50 via-white to-amber-50 border-3 border-slate-900 rounded-3xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-sky-600" />
                  Your Budget Per Person ({activeCurrency.code})
                </span>
                <p className="text-xs font-bold text-slate-600">
                  {includeFlight
                    ? 'Includes round-trip flight estimate, stay, meals & local transit'
                    : 'Ignores flight price — covers stay, meals & local transit only'}
                </p>
              </div>

              {/* Editable Native Amount Box */}
              <div className="flex items-center gap-1.5 bg-white border-2.5 border-slate-900 rounded-2xl px-3 py-1.5 shadow-[3px_3px_0px_#0f172a]">
                <span className="font-display text-xl font-bold text-slate-700">
                  {activeCurrency.symbol}
                </span>
                <input
                  aria-label="Budget per person"
                  type="text"
                  inputMode="numeric"
                  value={inputText}
                  onChange={(e) => handleTextChange(e.target.value)}
                  onBlur={handleInputBlur}
                  className="w-32 font-display text-2xl font-bold text-slate-900 focus:outline-none bg-transparent"
                />
              </div>
            </div>

            <input
              aria-label="Budget slider"
              type="range"
              min={nativeCfg.min}
              max={nativeCfg.max}
              step={nativeCfg.step}
              value={Math.min(nativeCfg.max, Math.max(nativeCfg.min, nativeAmount))}
              onChange={(e) => setNativeAmount(Number(e.target.value))}
              className="cartoon-slider w-full"
            />

            {/* Quick Native Currency Presets */}
            <div className="flex flex-wrap gap-2">
              {nativeCfg.presets.map((preset) => {
                const active = Math.abs(nativeAmount - preset) < nativeCfg.step;
                return (
                  <button
                    type="button"
                    key={preset}
                    onClick={() => setNativeAmount(preset)}
                    className={`cartoon-btn px-3.5 py-1.5 rounded-full text-xs font-extrabold ${
                      active
                        ? 'bg-yellow-300 text-slate-900'
                        : 'bg-white hover:bg-amber-50 text-slate-700'
                    }`}
                  >
                    {activeCurrency.symbol}
                    {preset.toLocaleString(
                      currencyCode === 'INR' ? 'en-IN' : 'en-US'
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Days & Travelers Steppers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-sky-50 border-2 border-slate-900 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-black uppercase text-slate-600">
                  🗓️ Trip Length
                </div>
                <div className="font-display text-2xl font-bold text-slate-900">
                  {days} Days
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease trip days"
                  onClick={() => setDays(Math.max(2, days - 1))}
                  className="cartoon-btn bg-white w-9 h-9 rounded-xl flex items-center justify-center"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Increase trip days"
                  onClick={() => setDays(Math.min(14, days + 1))}
                  className="cartoon-btn bg-white w-9 h-9 rounded-xl flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-rose-50 border-2 border-slate-900 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-black uppercase text-slate-600">
                  👥 Travelers
                </div>
                <div className="font-display text-2xl font-bold text-slate-900">
                  {travelers} {travelers === 1 ? 'Person' : 'People'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease travelers"
                  onClick={() => setTravelers(Math.max(1, travelers - 1))}
                  className="cartoon-btn bg-white w-9 h-9 rounded-xl flex items-center justify-center"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Increase travelers"
                  onClick={() => setTravelers(Math.min(8, travelers + 1))}
                  className="cartoon-btn bg-white w-9 h-9 rounded-xl flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Flight Inclusion Choice (Include vs Ignore in Budget Math) */}
          <div className="bg-amber-50 border-2 border-slate-900 rounded-2xl p-4 space-y-2.5">
            <div className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
              <Plane className="w-4 h-4 text-sky-600" />
              Include Flight Price in Trip Budget?
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setIncludeFlight(true)}
                className={`cartoon-btn rounded-2xl px-4 py-2.5 text-left flex items-center gap-3 ${
                  includeFlight
                    ? 'bg-sky-300 text-slate-900'
                    : 'bg-white hover:bg-sky-50 text-slate-700'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-white border-2 border-slate-900 flex items-center justify-center shrink-0">
                  <Plane className="w-4 h-4 text-sky-700" />
                </div>
                <div>
                  <div className="font-display font-bold text-sm leading-tight">
                    Include Flight Price
                  </div>
                  <div className="text-[11px] font-bold text-slate-700">
                    Adds estimated RT airfare to total
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setIncludeFlight(false)}
                className={`cartoon-btn rounded-2xl px-4 py-2.5 text-left flex items-center gap-3 ${
                  !includeFlight
                    ? 'bg-emerald-300 text-slate-900'
                    : 'bg-white hover:bg-emerald-50 text-slate-700'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-white border-2 border-slate-900 flex items-center justify-center shrink-0">
                  <Train className="w-4 h-4 text-emerald-700" />
                </div>
                <div>
                  <div className="font-display font-bold text-sm leading-tight">
                    Ignore Flight Price
                  </div>
                  <div className="text-[11px] font-bold text-slate-700">
                    Road/train or booking flights separately
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Preferred Vibe */}
          <div>
            <span className="text-xs font-black uppercase text-slate-600 block mb-2">
              ✨ What kind of trip do you want?
            </span>
            <div className="flex flex-wrap gap-2">
              {VIBE_OPTIONS.map((opt) => {
                const active = preferredVibe === opt.value;
                return (
                  <button
                    type="button"
                    key={opt.value}
                    onClick={() => setPreferredVibe(opt.value)}
                    className={`cartoon-btn px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-extrabold ${
                      active
                        ? 'bg-emerald-300 text-slate-900'
                        : 'bg-white hover:bg-sky-50 text-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit CTA */}
          <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs font-extrabold text-slate-600">
              Total group budget:{' '}
              <span className="text-slate-900 font-black">
                {activeCurrency.symbol}
                {groupTotalNative.toLocaleString(
                  currencyCode === 'INR' ? 'en-IN' : 'en-US'
                )}
              </span>{' '}
              for {travelers} {travelers === 1 ? 'traveler' : 'travelers'}
            </div>

            <button
              type="submit"
              className="cartoon-btn w-full sm:w-auto bg-yellow-300 hover:bg-yellow-400 px-7 py-3.5 rounded-2xl font-display text-base sm:text-lg font-bold text-slate-900 flex items-center justify-center gap-2"
            >
              <Sparkles className="w-5 h-5" />
              Show My Trip Plans
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
