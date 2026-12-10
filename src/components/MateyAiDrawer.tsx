import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Send,
  Sparkles,
  Globe,
  Languages,
  Loader2,
  Trash2,
  ExternalLink,
  CalendarPlus,
  Compass,
  Plane,
  Target,
  Clock,
  Check,
  Zap,
  Wifi,
  KeyRound,
} from 'lucide-react';
import type {
  MateyAction,
  MateyMessage,
  MateyTripContext,
} from '../types/travel';
import {
  askMateyAI,
  getMateyQuotaStats,
  MATEY_LANGUAGE_OPTIONS,
  MateyMissingKeyError,
  setCustomOpenRouterKey,
  type MateyLanguageCode,
} from '../services/mateyAiService';
import { formatMoney } from '../utils/currency';
import { TravelMateMascot } from './CartoonArt';

interface MateyAiDrawerProps {
  open: boolean;
  onClose: () => void;
  context: MateyTripContext;
  pendingPrompt?: string | null;
  onClearPendingPrompt: () => void;
  onExecuteAction: (action: MateyAction) => Promise<void> | void;
}

/**
 * Lightweight, XSS-safe Markdown renderer supporting headings, bullets,
 * bold text, inline code, and external links without third-party dependencies.
 */
function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokenRegex =
    /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sky-700 underline decoration-sky-400 font-extrabold hover:text-sky-900"
        >
          {linkMatch[1]}
        </a>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-black text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="bg-amber-100 border border-slate-300 rounded px-1 py-0.5 text-[11px] font-mono text-slate-900"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const MarkdownContent: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split(/\r?\n/);

  return (
    <div className="space-y-1.5 text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        if (/^#{1,4}\s+/.test(line)) {
          const clean = line.replace(/^#{1,4}\s+/, '');
          return (
            <h4
              key={idx}
              className="font-display text-sm sm:text-base font-bold text-slate-900 pt-1"
            >
              {renderInlineMarkdown(clean)}
            </h4>
          );
        }

        const bulletMatch = line.match(/^([-*]|\d+\.)\s+(.*)$/);
        if (bulletMatch) {
          const isNumbered = /\d+\./.test(bulletMatch[1]);
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="font-black text-sky-600 shrink-0 mt-0.5">
                {isNumbered ? bulletMatch[1] : '•'}
              </span>
              <span className="flex-1">{renderInlineMarkdown(bulletMatch[2])}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
};

export const MateyAiDrawer: React.FC<MateyAiDrawerProps> = ({
  open,
  onClose,
  context,
  pendingPrompt,
  onClearPendingPrompt,
  onExecuteAction,
}) => {
  const [messages, setMessages] = useState<MateyMessage[]>([]);
  const [input, setInput] = useState('');
  const [languagePref, setLanguagePref] = useState<MateyLanguageCode>('auto');
  const [liveWebSearch, setLiveWebSearch] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsKeySetup, setNeedsKeySetup] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [appliedActionIds, setAppliedActionIds] = useState<Set<string>>(
    () => new Set()
  );
  const [quota, setQuota] = useState(() => getMateyQuotaStats());

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inFlightRef = useRef(false);
  const lastSendAtRef = useRef(0);

  const cur = context.currency;
  const dest = context.destination;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (customPrompt?: string) => {
    const promptToSend = (customPrompt ?? input).trim();
    if (!promptToSend || inFlightRef.current) return;

    // Protect free-tier rate limit from accidental rapid double-clicks
    const now = Date.now();
    if (now - lastSendAtRef.current < 1200) return;
    lastSendAtRef.current = now;

    inFlightRef.current = true;
    setErrorMsg(null);
    setNeedsKeySetup(false);
    setLastFailedPrompt(promptToSend);
    if (!customPrompt) setInput('');

    const lastMsg = messages[messages.length - 1];
    const isSameRetry =
      lastMsg?.role === 'user' && lastMsg.content === promptToSend;

    if (!isSameRetry) {
      const userMsg: MateyMessage = {
        id: `u-${now}`,
        role: 'user',
        content: promptToSend,
        createdAt: now,
      };
      setMessages([...messages, userMsg]);
    }
    setIsLoading(true);

    try {
      const reply = await askMateyAI({
        prompt: promptToSend,
        history: isSameRetry ? messages.slice(0, -1) : messages,
        context,
        languagePref,
        liveWebSearch,
      });

      const assistantMsg: MateyMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: reply.content,
        createdAt: Date.now(),
        citations: reply.citations,
        actions: reply.actions,
        modelUsed: reply.modelUsed,
        webGrounded: reply.webGrounded,
        cached: reply.cached,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setQuota(getMateyQuotaStats());
      setLastFailedPrompt(null);
    } catch (err) {
      if (err instanceof MateyMissingKeyError) {
        setNeedsKeySetup(true);
      }
      setErrorMsg(
        err instanceof Error ? err.message : 'Something went wrong asking Matey AI.'
      );
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (open && pendingPrompt && pendingPrompt.trim()) {
      const p = pendingPrompt.trim();
      onClearPendingPrompt();
      queueMicrotask(() => {
        void handleSend(p);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingPrompt]);

  const quickPrompts = [
    `Plan a smart ${context.tripDays}-day itinerary for ${dest.name} within ${formatMoney(
      context.targetBudgetPerPerson,
      cur
    )}`,
    `What is the live weather & best local food to try in ${dest.name}?`,
    `${dest.name} का ${context.tripDays} दिन का पूरा ट्रिप और बजट प्लान हिंदी में बताओ`,
    `Suggest 3 budget-friendly weekend cities under ${formatMoney(
      context.targetBudgetPerPerson,
      cur
    )}`,
  ];

  const handleActionClick = async (actionKey: string, action: MateyAction) => {
    await onExecuteAction(action);
    setAppliedActionIds((prev) => {
      const next = new Set(prev);
      next.add(actionKey);
      return next;
    });
  };

  const renderActionLabel = (action: MateyAction): { icon: React.ReactNode; text: string } => {
    switch (action.type) {
      case 'plan_city':
        return {
          icon: <Compass className="w-3.5 h-3.5" />,
          text: `Plan ${action.city}`,
        };
      case 'add_itinerary':
        return {
          icon: <CalendarPlus className="w-3.5 h-3.5" />,
          text: `Add "${action.title}" (Day ${action.day})`,
        };
      case 'set_days':
        return {
          icon: <Clock className="w-3.5 h-3.5" />,
          text: `Set ${action.days} Days`,
        };
      case 'set_budget':
        return {
          icon: <Target className="w-3.5 h-3.5" />,
          text: `Set Goal ${formatMoney(
            action.budgetNative / Math.max(0.01, cur.rateFromUSD),
            cur
          )}`,
        };
      case 'toggle_flight':
        return {
          icon: <Plane className="w-3.5 h-3.5" />,
          text: action.includeFlight ? 'Include Flight' : 'Turn Flight Off',
        };
    }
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
          className="fixed inset-0 z-[95] bg-slate-900/55 flex justify-end"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            aria-label="Matey AI Travel Assistant"
            className="w-full max-w-xl h-[100dvh] bg-[#FFFBEB] border-l-0 sm:border-l-3 border-slate-900 shadow-[-8px_0px_0px_#0f172a] flex flex-col"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-yellow-200 via-amber-100 to-sky-200 border-b-3 border-slate-900 px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <TravelMateMascot className="w-11 h-11 shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-xl font-bold text-slate-900 leading-none">
                      Matey AI
                    </h2>
                    <span className="bg-emerald-300 border-2 border-slate-900 rounded-full px-2 py-0.5 text-[10px] font-black flex items-center gap-1">
                      <Wifi className="w-3 h-3" /> Live Web
                    </span>
                    <span className="bg-white border-2 border-slate-900 rounded-full px-2 py-0.5 text-[10px] font-black flex items-center gap-1">
                      <Zap className="w-3 h-3 text-amber-500" /> Free ·{' '}
                      {quota.requestsToday}/{quota.recommendedDailyLimit}
                    </span>
                  </div>
                  <p className="text-[11px] font-extrabold text-slate-700 truncate mt-0.5">
                    Any language · {dest.name} ({context.tripDays}d ·{' '}
                    {formatMoney(context.totalEstimatedCostPerPerson, cur)})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setErrorMsg(null);
                    }}
                    title="Clear chat history"
                    className="cartoon-btn bg-white hover:bg-rose-100 w-9 h-9 rounded-xl flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4 text-slate-800" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Matey AI"
                  className="cartoon-btn bg-rose-300 hover:bg-rose-400 w-9 h-9 rounded-xl flex items-center justify-center"
                >
                  <X className="w-4 h-4 text-slate-900" />
                </button>
              </div>
            </div>

            {/* Controls Bar: Any-Language Selector + Live Internet Search Switch */}
            <div className="bg-white border-b-2 border-slate-900 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                <Languages className="w-3.5 h-3.5 text-sky-600" />
                <span>Language:</span>
                <select
                  aria-label="Matey AI reply language"
                  value={languagePref}
                  onChange={(e) =>
                    setLanguagePref(e.target.value as MateyLanguageCode)
                  }
                  className="cartoon-input rounded-xl px-2 py-1 text-xs font-extrabold bg-amber-50 cursor-pointer"
                >
                  {MATEY_LANGUAGE_OPTIONS.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setLiveWebSearch((v) => !v)}
                className={`cartoon-btn px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1.5 ${
                  liveWebSearch
                    ? 'bg-sky-200 text-slate-900'
                    : 'bg-slate-100 text-slate-600'
                }`}
                title="Uses OpenRouter real-time web search + live Open-Meteo & Wikipedia data"
              >
                <Globe className="w-3.5 h-3.5" />
                {liveWebSearch ? 'Real-Time Web: ON' : 'Fast Mode (Wiki + Weather)'}
              </button>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="space-y-4">
                  <div className="cartoon-card-sm bg-white rounded-3xl p-4 space-y-2">
                    <div className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-amber-500" />
                      Namaste / Hello / Bonjour! I&apos;m Matey AI
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-700">
                      Ask me anything in <strong>any language</strong>—live weather,
                      street food, visas, local trains, or custom day-by-day plans. I am
                      directly synced to your{' '}
                      <span className="font-black text-sky-700">
                        {dest.name} ({context.tripDays}d · {cur.code})
                      </span>{' '}
                      trip and can update your itinerary or destination in one click!
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      Try Asking Right Now
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {quickPrompts.map((qp, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleSend(qp)}
                          className="cartoon-btn text-left bg-white hover:bg-yellow-100 rounded-2xl px-3.5 py-2.5 text-xs font-extrabold text-slate-900 flex items-center justify-between gap-2"
                        >
                          <span>{qp}</span>
                          <Send className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[92%] rounded-2xl px-4 py-3 border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] ${
                        msg.role === 'user'
                          ? 'bg-sky-200 text-slate-900'
                          : 'bg-white text-slate-900'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <p className="text-xs sm:text-sm font-extrabold">
                          {msg.content}
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          <MarkdownContent text={msg.content} />

                          {/* Interactive App-Sync Action Pills */}
                          {msg.actions && msg.actions.length > 0 && (
                            <div className="pt-2 border-t-2 border-dashed border-slate-200 flex flex-wrap gap-1.5">
                              {msg.actions.map((act, idx) => {
                                const actionKey = `${msg.id}-${idx}`;
                                const done = appliedActionIds.has(actionKey);
                                const { icon, text } = renderActionLabel(act);
                                return (
                                  <button
                                    key={actionKey}
                                    type="button"
                                    disabled={done}
                                    onClick={() =>
                                      handleActionClick(actionKey, act)
                                    }
                                    className={`cartoon-btn px-2.5 py-1 rounded-xl text-[11px] font-extrabold flex items-center gap-1 ${
                                      done
                                        ? 'bg-emerald-300 text-slate-900'
                                        : 'bg-yellow-300 hover:bg-yellow-400 text-slate-900'
                                    }`}
                                  >
                                    {done ? (
                                      <Check className="w-3 h-3 stroke-[3]" />
                                    ) : (
                                      icon
                                    )}
                                    <span>{done ? `Synced ✓` : text}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Live Web Sources + Model Badge */}
                          {(msg.citations?.length || msg.modelUsed) && (
                            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-600">
                              {msg.webGrounded && (
                                <span className="bg-emerald-100 border border-slate-400 rounded-full px-2 py-0.5 text-emerald-800 font-extrabold">
                                  🌐 Live Info
                                </span>
                              )}
                              {msg.cached && (
                                <span className="bg-amber-100 border border-slate-400 rounded-full px-2 py-0.5 text-amber-900 font-extrabold">
                                  ⚡ Instant Cache
                                </span>
                              )}
                              {msg.citations?.slice(0, 3).map((cit, i) => (
                                <a
                                  key={i}
                                  href={cit.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="bg-slate-100 hover:bg-sky-100 border border-slate-400 rounded-full px-2 py-0.5 inline-flex items-center gap-1 text-slate-700 max-w-[170px] truncate"
                                >
                                  <span className="truncate">{cit.title}</span>
                                  <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}

              {isLoading && (
                <div className="flex items-start">
                  <div className="bg-white border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] rounded-2xl px-4 py-3 flex items-center gap-2 text-xs font-extrabold text-slate-700">
                    <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                    <span>
                      Checking live weather, web info & crafting your answer...
                    </span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="bg-rose-100 border-2 border-slate-900 rounded-2xl p-3.5 text-xs font-extrabold text-rose-900 space-y-2.5">
                  <div>⚠️ {errorMsg}</div>
                  {needsKeySetup && (
                    <div className="bg-white border-2 border-slate-900 rounded-xl p-2.5 space-y-2 text-slate-900">
                      <div className="flex items-center gap-1.5 text-[11px] font-black uppercase">
                        <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                        Quick Fix: Paste OpenRouter Key (Saved Locally)
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="password"
                          value={keyDraft}
                          onChange={(e) => setKeyDraft(e.target.value)}
                          placeholder="sk-or-v1-..."
                          aria-label="OpenRouter API Key"
                          className="cartoon-input flex-1 rounded-xl px-2.5 py-1.5 text-xs font-bold"
                        />
                        <button
                          type="button"
                          disabled={!keyDraft.trim()}
                          onClick={() => {
                            const cleaned = keyDraft.trim();
                            if (!cleaned) return;
                            setCustomOpenRouterKey(cleaned);
                            setKeyDraft('');
                            setNeedsKeySetup(false);
                            setErrorMsg(null);
                            if (lastFailedPrompt) {
                              lastSendAtRef.current = 0;
                              void handleSend(lastFailedPrompt);
                            }
                          }}
                          className="cartoon-btn bg-yellow-300 hover:bg-yellow-400 px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0"
                        >
                          Save & Retry
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="bg-white border-t-3 border-slate-900 p-3 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Ask in any language about ${dest.name}...`}
                  disabled={isLoading}
                  className="cartoon-input flex-1 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-900 placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  aria-label="Send message to Matey AI"
                  className="cartoon-btn bg-yellow-300 hover:bg-yellow-400 disabled:opacity-50 px-4 py-2.5 rounded-2xl font-display font-bold text-sm text-slate-900 flex items-center gap-1.5 shrink-0"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">Ask</span>
                </button>
              </div>
            </form>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
