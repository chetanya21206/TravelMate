import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Printer, Copy, Check, Plane } from 'lucide-react';
import type {
  BudgetBreakdown,
  CurrencyConfig,
  Destination,
  ItineraryItem,
} from '../types/travel';
import { formatMoney } from '../utils/currency';

interface BoardingPassModalProps {
  open: boolean;
  onClose: () => void;
  destination: Destination;
  tripDays: number;
  travelers: number;
  budget: BudgetBreakdown;
  itinerary: ItineraryItem[];
  currency: CurrencyConfig;
}

export const BoardingPassModal: React.FC<BoardingPassModalProps> = ({
  open,
  onClose,
  destination,
  tripDays,
  travelers,
  budget,
  itinerary,
  currency,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const totalPerPerson =
    budget.flights +
    budget.accommodation +
    budget.food +
    budget.activities +
    budget.shoppingBuffer;
  const totalGroup = totalPerPerson * travelers;

  const handleCopySummary = () => {
    const lines: string[] = [
      `✈️ TRAVELMATE BOARDING PASS — ${destination.name}, ${destination.country}`,
      `Duration: ${tripDays} Days | Travelers: ${travelers}`,
      `Budget: ${formatMoney(totalPerPerson, currency)}/person (${formatMoney(
        totalGroup,
        currency
      )} total)`,
      '',
      '🗓️ ITINERARY:',
    ];
    for (let d = 1; d <= tripDays; d++) {
      const items = itinerary.filter((i) => i.day === d);
      lines.push(`Day ${d}:`);
      if (items.length === 0) {
        lines.push('  - Free exploration day!');
      } else {
        items.forEach((item) => {
          lines.push(
            `  ${item.emoji} [${item.timeOfDay}] ${item.title} (${
              item.cost === 0 ? 'FREE' : formatMoney(item.cost, currency)
            })`
          );
        });
      }
    }
    navigator.clipboard.writeText(lines.join('\n')).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] bg-slate-900/60 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.86, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="cartoon-card rounded-[2rem] bg-white max-w-2xl w-full max-h-[88vh] overflow-y-auto"
          >
            {/* Ticket Top Strip */}
            <div className="bg-sky-400 border-b-3 border-slate-900 p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-yellow-300 border-2 border-slate-900 flex items-center justify-center">
                  <Plane className="w-6 h-6 text-slate-900" />
                </div>
                <div>
                  <div className="text-[11px] font-black uppercase tracking-widest text-slate-900">
                    TravelMate Official Ticket
                  </div>
                  <h3 className="font-display text-2xl font-bold text-slate-900 leading-tight">
                    BOARDING PASS · {destination.stampCode}
                  </h3>
                </div>
              </div>
              <button
                aria-label="Close boarding pass"
                onClick={onClose}
                className="cartoon-btn bg-white w-10 h-10 rounded-full flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Ticket Body */}
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-amber-50 border-2 border-slate-900 rounded-2xl p-3">
                  <div className="text-[10px] font-black uppercase text-slate-500">
                    Destination
                  </div>
                  <div className="font-display font-bold text-base">
                    {destination.name}
                  </div>
                </div>
                <div className="bg-amber-50 border-2 border-slate-900 rounded-2xl p-3">
                  <div className="text-[10px] font-black uppercase text-slate-500">
                    Duration
                  </div>
                  <div className="font-display font-bold text-base">
                    {tripDays} Days
                  </div>
                </div>
                <div className="bg-amber-50 border-2 border-slate-900 rounded-2xl p-3">
                  <div className="text-[10px] font-black uppercase text-slate-500">
                    Travelers
                  </div>
                  <div className="font-display font-bold text-base">
                    {travelers} Explorer{travelers > 1 ? 's' : ''}
                  </div>
                </div>
                <div className="bg-emerald-100 border-2 border-slate-900 rounded-2xl p-3">
                  <div className="text-[10px] font-black uppercase text-slate-600">
                    Group Total
                  </div>
                  <div className="font-display font-bold text-base">
                    {formatMoney(totalGroup, currency)}
                  </div>
                </div>
              </div>

              {/* Dotted Perforation */}
              <div className="border-t-3 border-dashed border-slate-300 my-2" />

              {/* Day-by-Day Snapshot */}
              <div>
                <h4 className="font-display text-lg font-bold text-slate-900 mb-3">
                  🗺️ Trip Itinerary Snapshot
                </h4>
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {Array.from({ length: tripDays }).map((_, idx) => {
                    const day = idx + 1;
                    const items = itinerary.filter((i) => i.day === day);
                    return (
                      <div
                        key={day}
                        className="border-2 border-slate-900 rounded-2xl p-3 bg-slate-50"
                      >
                        <div className="font-display font-bold text-sm text-sky-700 mb-1">
                          Day {day}
                        </div>
                        {items.length === 0 ? (
                          <div className="text-xs font-bold text-slate-500">
                            Free wandering & spontaneous cafe stops!
                          </div>
                        ) : (
                          <ul className="space-y-1 text-xs font-bold text-slate-800">
                            {items.map((item) => (
                              <li
                                key={item.id}
                                className="flex items-center justify-between gap-2"
                              >
                                <span>
                                  {item.emoji} {item.title}{' '}
                                  <span className="text-slate-500">
                                    ({item.timeOfDay})
                                  </span>
                                </span>
                                <span className="shrink-0">
                                  {item.cost === 0
                                    ? 'FREE'
                                    : formatMoney(item.cost, currency)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="text-xs font-black tracking-widest text-slate-400">
                  |||| ||| || |||| | ||| {destination.stampCode}
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    onClick={handleCopySummary}
                    className="cartoon-btn bg-sky-200 hover:bg-sky-300 px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4" /> Copied Plan!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" /> Copy Itinerary
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="cartoon-btn bg-yellow-300 hover:bg-yellow-400 px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
                  >
                    <Printer className="w-4 h-4" /> Print Ticket
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
