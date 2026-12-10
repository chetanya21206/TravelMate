import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sun, Moon, Waves, Sunset, Check, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { AppTheme } from '../types/travel';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  isOverBudget: boolean;
}

const THEME_OPTIONS: {
  id: AppTheme;
  name: string;
  desc: string;
  swatch: string;
  icon: typeof Sun;
}[] = [
  {
    id: 'light',
    name: 'Sunny Light',
    desc: 'Warm cream & crisp sky',
    swatch: 'bg-gradient-to-br from-sky-200 via-amber-100 to-yellow-200',
    icon: Sun,
  },
  {
    id: 'dark',
    name: 'Midnight Dark',
    desc: 'Easy on eyes at night',
    swatch: 'bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white',
    icon: Moon,
  },
  {
    id: 'ocean',
    name: 'Ocean Breeze',
    desc: 'Fresh coastal mint & aqua',
    swatch: 'bg-gradient-to-br from-cyan-200 via-teal-100 to-emerald-200',
    icon: Waves,
  },
  {
    id: 'sunset',
    name: 'Sunset Coral',
    desc: 'Golden hour peach glow',
    swatch: 'bg-gradient-to-br from-rose-200 via-orange-200 to-amber-200',
    icon: Sunset,
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  theme,
  onChangeTheme,
  isOverBudget,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[105] bg-slate-900/60 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.92, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            aria-label="TravelMate Settings"
            className="cartoon-card rounded-[2rem] bg-white max-w-md w-full p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-2 border-b-2 border-dashed border-slate-300 pb-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  ⚙️ Display Settings
                </h2>
                <p className="text-xs font-bold text-slate-600">
                  Pick your visual theme & inspect live budget alert status.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="cartoon-btn bg-rose-300 hover:bg-rose-400 w-9 h-9 rounded-full flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Theme Grid */}
            <div className="space-y-2.5">
              <div className="text-xs font-black uppercase text-slate-600">
                🎨 Choose Theme
              </div>
              <div className="grid grid-cols-2 gap-3">
                {THEME_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = theme === opt.id;
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => onChangeTheme(opt.id)}
                      className={`cartoon-btn rounded-2xl p-3 text-left flex flex-col justify-between gap-2 ${
                        active
                          ? 'bg-yellow-300 text-slate-900 ring-2 ring-sky-400'
                          : 'bg-white hover:bg-slate-50 text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`w-8 h-8 rounded-xl border-2 border-slate-900 flex items-center justify-center ${opt.swatch}`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        {active && (
                          <span className="bg-emerald-300 border border-slate-900 rounded-full p-0.5">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="font-display font-bold text-sm leading-tight">
                          {opt.name}
                        </div>
                        <div className="text-[11px] font-bold opacity-80">
                          {opt.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Budget Alert Status Indicator */}
            <div
              className={`border-2 border-slate-900 rounded-2xl p-3.5 flex items-center gap-3 ${
                isOverBudget ? 'bg-rose-200' : 'bg-emerald-200'
              }`}
            >
              {isOverBudget ? (
                <AlertTriangle className="w-5 h-5 text-slate-900 shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-slate-900 shrink-0" />
              )}
              <div className="text-xs font-extrabold text-slate-900">
                {isOverBudget
                  ? 'Over-Budget Alert Active: UI highlights reddish until trip cost fits your goal.'
                  : 'Within Budget: Your selected theme is active with green goal status.'}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
