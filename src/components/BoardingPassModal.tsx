import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Printer, Copy, Check, Plane, Train, CalendarDays, MapPin } from 'lucide-react';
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
  includeFlight: boolean;
}

/**
 * Generates deterministic Code-128-style barcode bars from the confirmation ref
 * so the printed pass looks crisp without relying on fallback fonts or pipe characters.
 */
const BarcodeGraphic: React.FC<{ code: string }> = ({ code }) => {
  const bars = useMemo(() => {
    const out: { x: number; w: number }[] = [];
    let cursor = 4;
    for (let i = 0; i < 42; i++) {
      const ch = code.charCodeAt(i % code.length);
      const width = ((ch + i * 7) % 3) + 1.2;
      const gap = ((ch * 3 + i) % 3) + 1.6;
      out.push({ x: cursor, w: width });
      cursor += width + gap;
    }
    return { items: out, totalWidth: cursor + 4 };
  }, [code]);

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${bars.totalWidth} 38`}
        className="w-full max-w-[200px] h-9"
        role="img"
        aria-label={`Boarding pass barcode ${code}`}
      >
        {bars.items.map((b, idx) => (
          <rect
            key={idx}
            x={b.x}
            y={2}
            width={b.w}
            height={34}
            rx={0.5}
            fill="#0f172a"
          />
        ))}
      </svg>
      <span className="font-mono text-[10px] font-bold tracking-[0.22em] text-slate-700 mt-0.5">
        {code}
      </span>
    </div>
  );
};

export const BoardingPassModal: React.FC<BoardingPassModalProps> = ({
  open,
  onClose,
  destination,
  tripDays,
  travelers,
  budget,
  itinerary,
  currency,
  includeFlight,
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

  const pnrCode = `TM-${destination.stampCode}-${tripDays}D${travelers}P`;
  const issuedDate = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }).format(new Date()),
    []
  );

  const handleCopySummary = () => {
    const lines: string[] = [
      `✈️ TRAVELMATE BOARDING PASS — ${destination.name}, ${destination.country} (${destination.stampCode})`,
      `PNR: ${pnrCode} | Issued: ${issuedDate}`,
      `Duration: ${tripDays} Days | Travelers: ${travelers} | Mode: ${
        includeFlight ? 'Round-Trip Flight + Ground' : 'Road / Train (No Flight)'
      }`,
      `Estimated Fare: ${formatMoney(totalPerPerson, currency)}/person (${formatMoney(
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

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="print-ticket-portal fixed inset-0 z-[100] bg-slate-900/65 flex items-center justify-center p-2.5 sm:p-4"
        >
          <motion.div
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 16, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`TravelMate Boarding Pass for ${destination.name}`}
            className="print-ticket-card cartoon-card rounded-3xl sm:rounded-[2rem] bg-white max-w-3xl w-full max-h-[92vh] sm:max-h-[90vh] overflow-y-auto"
          >
            {/* Airline Header Strip */}
            <div className="bg-sky-400 border-b-3 border-slate-900 px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-yellow-300 border-2 border-slate-900 flex items-center justify-center shrink-0">
                  {includeFlight ? (
                    <Plane className="w-5 h-5 sm:w-6 sm:h-6 text-slate-900" />
                  ) : (
                    <Train className="w-5 h-5 sm:w-6 sm:h-6 text-slate-900" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.18em] text-slate-900 truncate">
                    TravelMate Explorer Pass · PNR {pnrCode}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-tight truncate">
                    {destination.name.toUpperCase()} ({destination.stampCode})
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden sm:inline-block bg-white border-2 border-slate-900 rounded-full px-3 py-1 text-[11px] font-black uppercase text-slate-900">
                  {includeFlight ? 'Air + Ground' : 'Rail / Road'}
                </span>
                <button
                  type="button"
                  aria-label="Close boarding pass"
                  onClick={onClose}
                  className="print-hide cartoon-btn bg-white hover:bg-rose-100 w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-slate-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Authentic Two-Part Ticket: Main Pass + Tear-off Stub */}
            <div className="grid grid-cols-1 md:grid-cols-12 border-b-3 border-slate-900">
              {/* Left Main Boarding Pass */}
              <div className="md:col-span-8 p-4 sm:p-5 space-y-4">
                {/* Route Graphic */}
                <div className="bg-sky-50 border-2 border-slate-900 rounded-2xl p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-black uppercase text-slate-500">
                      Origin
                    </div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-none">
                      HOME
                    </div>
                    <div className="text-[11px] font-bold text-slate-600 truncate">
                      {currency.code} Departure
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col items-center px-2">
                    <div className="w-full flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-slate-900 shrink-0" />
                      <div className="flex-1 border-t-2 border-dashed border-slate-900" />
                      <span className="bg-yellow-300 border-2 border-slate-900 rounded-full p-1 shrink-0">
                        {includeFlight ? (
                          <Plane className="w-3.5 h-3.5 text-slate-900" />
                        ) : (
                          <Train className="w-3.5 h-3.5 text-slate-900" />
                        )}
                      </span>
                      <div className="flex-1 border-t-2 border-dashed border-slate-900" />
                      <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                    </div>
                    <span className="text-[10px] font-black uppercase text-sky-700 mt-1">
                      {tripDays} Days · {itinerary.length} Planned Stops
                    </span>
                  </div>

                  <div className="text-right min-w-0">
                    <div className="text-[10px] font-black uppercase text-slate-500">
                      Destination
                    </div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-none">
                      {destination.stampCode}
                    </div>
                    <div className="text-[11px] font-bold text-slate-600 truncate">
                      {destination.name}, {destination.country}
                    </div>
                  </div>
                </div>

                {/* Passenger & Trip Metadata Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="bg-amber-50 border-2 border-slate-900 rounded-xl p-2.5">
                    <div className="text-[9px] font-black uppercase text-slate-500">
                      Travelers
                    </div>
                    <div className="font-display font-bold text-sm sm:text-base text-slate-900">
                      {travelers} {travelers === 1 ? 'Explorer' : 'Explorers'}
                    </div>
                  </div>
                  <div className="bg-amber-50 border-2 border-slate-900 rounded-xl p-2.5">
                    <div className="text-[9px] font-black uppercase text-slate-500">
                      Stay Length
                    </div>
                    <div className="font-display font-bold text-sm sm:text-base text-slate-900">
                      {tripDays}d / {Math.max(1, tripDays - 1)}n
                    </div>
                  </div>
                  <div className="bg-amber-50 border-2 border-slate-900 rounded-xl p-2.5">
                    <div className="text-[9px] font-black uppercase text-slate-500">
                      Travel Mode
                    </div>
                    <div className="font-display font-bold text-sm text-slate-900 truncate">
                      {includeFlight ? '✈️ Flight RT' : '🚆 Road/Train'}
                    </div>
                  </div>
                  <div className="bg-amber-50 border-2 border-slate-900 rounded-xl p-2.5">
                    <div className="text-[9px] font-black uppercase text-slate-500">
                      Issued
                    </div>
                    <div className="font-display font-bold text-sm text-slate-900">
                      {issuedDate}
                    </div>
                  </div>
                </div>

                {/* Itemized Fare Summary */}
                <div className="bg-slate-50 border-2 border-slate-900 rounded-xl p-3">
                  <div className="text-[10px] font-black uppercase text-slate-500 mb-1.5">
                    Itemized Fare Breakdown (Per Person)
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-extrabold text-slate-800">
                    <span>✈️ Flights: {formatMoney(budget.flights, currency)}</span>
                    <span>🏨 Stays: {formatMoney(budget.accommodation, currency)}</span>
                    <span>🍜 Meals: {formatMoney(budget.food, currency)}</span>
                    <span>🎟️ Activities: {formatMoney(budget.activities, currency)}</span>
                    <span>🚇 Transit: {formatMoney(budget.shoppingBuffer, currency)}</span>
                  </div>
                </div>
              </div>

              {/* Right Tear-Off Stub */}
              <div className="md:col-span-4 bg-amber-50 border-t-2 md:border-t-0 md:border-l-2 border-dashed border-slate-900 p-4 sm:p-5 flex flex-col justify-between gap-4 relative">
                {/* Decorative Ticket Cutout Notches (desktop tear seam) */}
                <span className="hidden md:block absolute -top-2.5 -left-2.5 w-5 h-5 rounded-full bg-slate-900 print:hidden" />
                <span className="hidden md:block absolute -bottom-2.5 -left-2.5 w-5 h-5 rounded-full bg-slate-900 print:hidden" />

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-black uppercase text-slate-500">
                      Boarding Stub
                    </div>
                    <div className="font-display text-2xl font-bold text-slate-900">
                      {destination.stampCode} · {tripDays}D
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-full border-2 border-dashed border-rose-600 flex flex-col items-center justify-center text-rose-700 -rotate-12 shrink-0">
                    <span className="text-[8px] font-black uppercase leading-none">
                      Travel
                    </span>
                    <span className="text-xs font-black leading-none">
                      {destination.stampCode}
                    </span>
                    <span className="text-[7px] font-black uppercase leading-none">
                      Verified
                    </span>
                  </div>
                </div>

                <div className="bg-emerald-200 border-2 border-slate-900 rounded-2xl p-3 space-y-1">
                  <div className="flex justify-between text-xs font-extrabold text-slate-800">
                    <span>Per Person:</span>
                    <span className="font-black text-slate-900">
                      {formatMoney(totalPerPerson, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-black text-slate-900 border-t border-slate-900/20 pt-1">
                    <span>Group ({travelers}):</span>
                    <span>{formatMoney(totalGroup, currency)}</span>
                  </div>
                </div>

                <div
                  className="border-2 border-slate-900 rounded-xl p-2"
                  style={{ backgroundColor: '#ffffff' }}
                >
                  <BarcodeGraphic code={pnrCode} />
                </div>
              </div>
            </div>

            {/* Full Day-by-Day Itinerary Section (unclipped in Print!) */}
            <div className="p-4 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <CalendarDays className="w-5 h-5 text-sky-600" />
                  Confirmed Day-by-Day Schedule
                </h4>
                <span className="text-xs font-extrabold text-slate-600">
                  {itinerary.length} {itinerary.length === 1 ? 'stop' : 'stops'} across{' '}
                  {tripDays} days
                </span>
              </div>

              <div className="print-expand grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-1">
                {Array.from({ length: tripDays }).map((_, idx) => {
                  const day = idx + 1;
                  const items = itinerary.filter((i) => i.day === day);
                  return (
                    <div
                      key={day}
                      className="print-day-block border-2 border-slate-900 rounded-2xl p-3 bg-slate-50"
                    >
                      <div className="font-display font-bold text-sm text-sky-700 mb-1.5 flex items-center justify-between">
                        <span>Day {day}</span>
                        <span className="text-[10px] font-black text-slate-500 uppercase">
                          {items.length} {items.length === 1 ? 'activity' : 'activities'}
                        </span>
                      </div>
                      {items.length === 0 ? (
                        <div className="text-xs font-bold text-slate-500">
                          Free wandering & local food stops!
                        </div>
                      ) : (
                        <ul className="space-y-1.5 text-xs font-bold text-slate-800">
                          {items.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-start justify-between gap-2 border-b border-dashed border-slate-300 pb-1 last:border-0 last:pb-0"
                            >
                              <span className="min-w-0">
                                {item.emoji} {item.title}{' '}
                                <span className="text-[11px] text-slate-500 font-semibold">
                                  ({item.timeOfDay} · {item.duration})
                                </span>
                              </span>
                              <span className="shrink-0 font-black text-slate-900">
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

              {/* Action Footer (Hidden when printing to paper/PDF) */}
              <div className="print-hide flex flex-wrap items-center justify-between gap-3 pt-2 border-t-2 border-dashed border-slate-300">
                <div className="text-[11px] font-extrabold text-slate-500">
                  Best season: {destination.bestSeason} ·{' '}
                  {destination.coordinates.lat.toFixed(2)}°N,{' '}
                  {destination.coordinates.lon.toFixed(2)}°E
                </div>
                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="cartoon-btn flex-1 sm:flex-initial justify-center bg-sky-200 hover:bg-sky-300 px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 text-slate-900"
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
                    type="button"
                    onClick={() => window.print()}
                    className="cartoon-btn flex-1 sm:flex-initial justify-center bg-yellow-300 hover:bg-yellow-400 px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 text-slate-900"
                  >
                    <Printer className="w-4 h-4" /> Print Ticket
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
