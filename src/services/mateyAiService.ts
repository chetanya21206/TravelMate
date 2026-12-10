import type {
  ActivityCategory,
  MateyAction,
  MateyCitation,
  MateyMessage,
  MateyTripContext,
  TimeOfDay,
} from '../types/travel';
import { formatMoney, getEffectiveFlightEstimate } from '../utils/currency';

const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const SERVER_PROXY_ENDPOINT = '/api/matey';
const CACHE_STORAGE_KEY = 'travelmate_matey_ai_cache_v1';
const QUOTA_STORAGE_KEY = 'travelmate_matey_ai_quota_v1';
const CUSTOM_KEY_STORAGE_KEY = 'travelmate_openrouter_key';

export class MateyMissingKeyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MateyMissingKeyError';
  }
}

export function setCustomOpenRouterKey(key: string): void {
  const cleaned = key.trim();
  try {
    if (cleaned) {
      localStorage.setItem(CUSTOM_KEY_STORAGE_KEY, cleaned);
      sessionStorage.setItem(CUSTOM_KEY_STORAGE_KEY, cleaned);
    } else {
      localStorage.removeItem(CUSTOM_KEY_STORAGE_KEY);
      sessionStorage.removeItem(CUSTOM_KEY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export const MATEY_LANGUAGE_OPTIONS = [
  { code: 'auto', label: 'Auto (Match Me)' },
  { code: 'English', label: 'English' },
  { code: 'Hindi (हिन्दी)', label: 'हिन्दी (Hindi)' },
  { code: 'Hinglish', label: 'Hinglish' },
  { code: 'Spanish (Español)', label: 'Español' },
  { code: 'French (Français)', label: 'Français' },
  { code: 'Japanese (日本語)', label: '日本語' },
  { code: 'Arabic (العربية)', label: 'العربية' },
  { code: 'German (Deutsch)', label: 'Deutsch' },
] as const;

export type MateyLanguageCode = (typeof MATEY_LANGUAGE_OPTIONS)[number]['code'];

interface ModelSpec {
  id: string;
  maxTokens: number;
  reasoningExcludeMinimal?: boolean;
  label: string;
}

const ONLINE_MODELS: ModelSpec[] = [
  {
    id: 'meta/muse-ember-1.1:free:online',
    maxTokens: 900,
    reasoningExcludeMinimal: true,
    label: 'Muse Ember (Live Web)',
  },
];

const FREE_FAST_MODELS: ModelSpec[] = [
  {
    id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
    maxTokens: 1400,
    label: 'Nemotron Nano (Fast Free)',
  },
  {
    id: 'meta/muse-ember-1.1:free',
    maxTokens: 900,
    reasoningExcludeMinimal: true,
    label: 'Muse Ember (Free)',
  },
  {
    id: 'nvidia/nemotron-3.5-lightning:free',
    maxTokens: 1400,
    label: 'Nemotron Lightning (Free)',
  },
  {
    id: 'openrouter/free',
    maxTokens: 1400,
    label: 'OpenRouter Free Router',
  },
];

interface CachedReply {
  content: string;
  citations: MateyCitation[];
  actions: MateyAction[];
  modelUsed: string;
  webGrounded: boolean;
  ts: number;
}

interface QuotaState {
  date: string;
  requestsToday: number;
}

function getTodayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getMateyQuotaStats(): {
  requestsToday: number;
  recommendedDailyLimit: number;
} {
  try {
    const raw = sessionStorage.getItem(QUOTA_STORAGE_KEY);
    if (!raw) return { requestsToday: 0, recommendedDailyLimit: 50 };
    const parsed = JSON.parse(raw) as QuotaState;
    if (parsed.date !== getTodayStr()) {
      return { requestsToday: 0, recommendedDailyLimit: 50 };
    }
    return {
      requestsToday: parsed.requestsToday || 0,
      recommendedDailyLimit: 50,
    };
  } catch {
    return { requestsToday: 0, recommendedDailyLimit: 50 };
  }
}

function incrementQuotaCount(): number {
  const today = getTodayStr();
  const current = getMateyQuotaStats();
  const next = current.requestsToday + 1;
  try {
    sessionStorage.setItem(
      QUOTA_STORAGE_KEY,
      JSON.stringify({ date: today, requestsToday: next })
    );
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

function getApiKey(): string {
  const envKey = (
    import.meta.env.VITE_OPENROUTER_API_KEY as string | undefined
  )?.trim();
  if (envKey) return envKey;
  try {
    return (
      localStorage.getItem(CUSTOM_KEY_STORAGE_KEY) ||
      sessionStorage.getItem(CUSTOM_KEY_STORAGE_KEY) ||
      ''
    ).trim();
  } catch {
    return '';
  }
}

function getCachedReply(cacheKey: string): CachedReply | null {
  try {
    const raw = sessionStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, CachedReply>;
    const entry = map[cacheKey];
    if (!entry) return null;
    // Expire cached real-time answers after 15 minutes
    if (Date.now() - entry.ts > 15 * 60 * 1000) return null;
    return entry;
  } catch {
    return null;
  }
}

function saveCachedReply(cacheKey: string, value: CachedReply): void {
  try {
    const raw = sessionStorage.getItem(CACHE_STORAGE_KEY);
    const map: Record<string, CachedReply> = raw ? JSON.parse(raw) : {};
    map[cacheKey] = value;
    const keys = Object.keys(map);
    if (keys.length > 20) {
      keys
        .sort((a, b) => map[a].ts - map[b].ts)
        .slice(0, keys.length - 20)
        .forEach((k) => delete map[k]);
    }
    sessionStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

interface LiveWebContext {
  summaryText: string;
  citations: MateyCitation[];
}

function stripHtml(s: string): string {
  return s.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, '&').trim();
}

/**
 * Fetches free real-time internet facts (Open-Meteo weather + local clock,
 * Wikipedia live search, Wikivoyage travel snippets) in parallel before AI inference.
 */
async function fetchLiveInternetContext(
  userQuery: string,
  ctx: MateyTripContext
): Promise<LiveWebContext> {
  const citations: MateyCitation[] = [];
  const sections: string[] = [];

  const cleanTopic = userQuery.replace(/[^\p{L}\p{N}\s-]/gu, ' ').trim();
  const topicAlreadyHasCity = cleanTopic
    .toLowerCase()
    .includes(ctx.destination.name.toLowerCase());
  const wikiSearchQuery = topicAlreadyHasCity
    ? cleanTopic.slice(0, 90)
    : cleanTopic.split(/\s+/).length >= 4
    ? cleanTopic.slice(0, 90)
    : cleanTopic.length >= 3
    ? `${ctx.destination.name} ${cleanTopic}`.slice(0, 90)
    : `${ctx.destination.name} ${ctx.destination.country}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3200);

  try {
    const weatherReq = fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${ctx.destination.coordinates.lat}&longitude=${ctx.destination.coordinates.lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3`,
      { signal: controller.signal }
    ).then((r) => (r.ok ? r.json() : null));

    const wikiReq = fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        wikiSearchQuery
      )}&srlimit=3&utf8=1&format=json&origin=*`,
      { signal: controller.signal }
    ).then((r) => (r.ok ? r.json() : null));

    const wikivoyageReq = fetch(
      `https://en.wikivoyage.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        ctx.destination.name
      )}&srlimit=2&utf8=1&format=json&origin=*`,
      { signal: controller.signal }
    ).then((r) => (r.ok ? r.json() : null));

    const [weatherRes, wikiRes, voyageRes] = await Promise.allSettled([
      weatherReq,
      wikiReq,
      wikivoyageReq,
    ]);

    if (weatherRes.status === 'fulfilled' && weatherRes.value?.current) {
      const w = weatherRes.value;
      const cur = w.current;
      const daily = w.daily;
      const forecastLines: string[] = [];
      if (Array.isArray(daily?.time)) {
        for (let i = 0; i < Math.min(3, daily.time.length); i++) {
          forecastLines.push(
            `${daily.time[i]}: ${daily.temperature_2m_min[i]}°C–${daily.temperature_2m_max[i]}°C, rain chance ${daily.precipitation_probability_max?.[i] ?? 0}%`
          );
        }
      }
      sections.push(
        `LIVE WEATHER & LOCAL TIME (${ctx.destination.name}, timezone ${w.timezone || 'local'}): Current time ${cur.time}, ${cur.temperature_2m}°C, wind ${cur.wind_speed_10m} km/h. 3-day forecast: ${forecastLines.join(' | ')}`
      );
      citations.push({
        title: `Open-Meteo Live Weather — ${ctx.destination.name}`,
        url: `https://open-meteo.com/en/docs`,
      });
    }

    if (
      wikiRes.status === 'fulfilled' &&
      Array.isArray(wikiRes.value?.query?.search)
    ) {
      const hits = wikiRes.value.query.search as Array<{
        title: string;
        snippet: string;
      }>;
      if (hits.length > 0) {
        const lines = hits.map((h) => {
          const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(
            h.title.replace(/ /g, '_')
          )}`;
          citations.push({ title: `Wikipedia: ${h.title}`, url });
          return `- ${h.title}: ${stripHtml(h.snippet)}`;
        });
        sections.push(`LIVE WIKIPEDIA RESULTS:\n${lines.join('\n')}`);
      }
    }

    if (
      voyageRes.status === 'fulfilled' &&
      Array.isArray(voyageRes.value?.query?.search)
    ) {
      const hits = voyageRes.value.query.search as Array<{
        title: string;
        snippet: string;
      }>;
      if (hits.length > 0) {
        const lines = hits.map((h) => {
          const url = `https://en.wikivoyage.org/wiki/${encodeURIComponent(
            h.title.replace(/ /g, '_')
          )}`;
          citations.push({ title: `Wikivoyage: ${h.title}`, url });
          return `- ${h.title}: ${stripHtml(h.snippet)}`;
        });
        sections.push(`LIVE WIKIVOYAGE GUIDE:\n${lines.join('\n')}`);
      }
    }
  } catch {
    // Graceful fallback if offline or timed out
  } finally {
    clearTimeout(timer);
  }

  return {
    summaryText: sections.join('\n\n'),
    citations,
  };
}

const VALID_TIME_OF_DAY: TimeOfDay[] = ['Morning', 'Afternoon', 'Evening'];
const VALID_CATEGORIES: ActivityCategory[] = [
  'Sightseeing',
  'Food',
  'Adventure',
  'Chill',
  'Transit',
  'Nature',
  'Culture',
  'Beach',
];

function sanitizeActions(raw: unknown, maxDays: number): MateyAction[] {
  if (!Array.isArray(raw)) return [];
  const out: MateyAction[] = [];

  for (const item of raw.slice(0, 6)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (obj.type === 'plan_city' && typeof obj.city === 'string' && obj.city.trim()) {
      out.push({ type: 'plan_city', city: obj.city.trim().slice(0, 60) });
    } else if (
      obj.type === 'add_itinerary' &&
      typeof obj.title === 'string' &&
      obj.title.trim()
    ) {
      const day = Math.min(Math.max(1, Number(obj.day) || 1), Math.max(14, maxDays));
      const timeOfDay = VALID_TIME_OF_DAY.includes(obj.timeOfDay as TimeOfDay)
        ? (obj.timeOfDay as TimeOfDay)
        : 'Morning';
      const category = VALID_CATEGORIES.includes(obj.category as ActivityCategory)
        ? (obj.category as ActivityCategory)
        : 'Sightseeing';
      const costUSD = Math.max(0, Math.min(5000, Number(obj.costUSD) || 0));
      out.push({
        type: 'add_itinerary',
        day,
        title: obj.title.trim().slice(0, 80),
        timeOfDay,
        costUSD,
        category,
        emoji: typeof obj.emoji === 'string' && obj.emoji.trim() ? obj.emoji.trim().slice(0, 4) : '📍',
        notes: typeof obj.notes === 'string' ? obj.notes.trim().slice(0, 120) : undefined,
      });
    } else if (obj.type === 'set_days' && Number(obj.days) >= 2 && Number(obj.days) <= 14) {
      out.push({ type: 'set_days', days: Math.round(Number(obj.days)) });
    } else if (obj.type === 'set_budget' && Number(obj.budgetNative) > 0) {
      out.push({ type: 'set_budget', budgetNative: Math.round(Number(obj.budgetNative)) });
    } else if (obj.type === 'toggle_flight' && typeof obj.includeFlight === 'boolean') {
      out.push({ type: 'toggle_flight', includeFlight: obj.includeFlight });
    }
  }
  return out;
}

function parseMateyResponse(
  rawText: string,
  maxDays: number
): { cleanContent: string; actions: MateyAction[] } {
  const tagRegex = /<matey_actions>([\s\S]*?)<\/matey_actions>/i;
  const match = rawText.match(tagRegex);
  let actions: MateyAction[] = [];

  if (match && match[1]) {
    try {
      const parsed = JSON.parse(match[1].trim());
      actions = sanitizeActions(parsed, maxDays);
    } catch {
      actions = [];
    }
  }

  const cleanContent = rawText
    .replace(tagRegex, '')
    // Strip partial unclosed tag if truncated by max_tokens
    .replace(/<matey_actions>[\s\S]*$/i, '')
    .trim();

  return { cleanContent, actions };
}

function extractOpenRouterCitations(message: Record<string, unknown>): MateyCitation[] {
  const out: MateyCitation[] = [];
  const annotations = message?.annotations;
  if (!Array.isArray(annotations)) return out;
  for (const ann of annotations) {
    if (!ann || typeof ann !== 'object') continue;
    const urlCitation = (ann as Record<string, unknown>).url_citation as
      | Record<string, unknown>
      | undefined;
    if (urlCitation && typeof urlCitation.url === 'string') {
      out.push({
        url: urlCitation.url,
        title:
          typeof urlCitation.title === 'string' && urlCitation.title.trim()
            ? urlCitation.title.trim()
            : new URL(urlCitation.url).hostname,
      });
    }
  }
  return out;
}

function dedupeCitations(list: MateyCitation[]): MateyCitation[] {
  const seen = new Set<string>();
  const out: MateyCitation[] = [];
  for (const item of list) {
    if (!item.url || seen.has(item.url)) continue;
    seen.add(item.url);
    out.push(item);
  }
  return out.slice(0, 6);
}

function buildSystemPrompt(
  ctx: MateyTripContext,
  languagePref: MateyLanguageCode,
  liveWeb: LiveWebContext
): string {
  const cur = ctx.currency;
  const d = ctx.destination;
  const flightCost = ctx.includeFlight
    ? getEffectiveFlightEstimate(d, cur.code)
    : 0;
  const itinerarySummary =
    ctx.itinerary.length > 0
      ? ctx.itinerary
          .slice(0, 12)
          .map(
            (i) =>
              `Day ${i.day} (${i.timeOfDay}): ${i.title} (${
                i.cost === 0 ? 'FREE' : formatMoney(i.cost, cur)
              })`
          )
          .join('; ')
      : 'Empty so far';

  const topSpots = d.mustDo
    .slice(0, 8)
    .map(
      (s) =>
        `${s.title} (${s.timeOfDay}, ${s.officialTicket}, USD ~${
          s.cost ?? 'gate-info'
        })`
    )
    .join('; ');

  const langRule =
    languagePref === 'auto'
      ? "ALWAYS detect the exact language and script of the user's latest message (e.g., Hindi Devanagari, Hinglish, English, Spanish, French, Japanese, Arabic, etc.) and answer fluently in THAT exact language."
      : `ALWAYS write your entire response fluently in ${languagePref} (unless the user explicitly asks to translate).`;

  return `You are **Matey AI**, the friendly, practical travel co-pilot built inside **TravelMate**.
Today's real date/time: ${new Date().toISOString()} (${Intl.DateTimeFormat().resolvedOptions().timeZone}).

LANGUAGE RULE:
${langRule}

ACTIVE TRAVELMATE TRIP STATE (always keep your math and advice 100% synced with this!):
- Destination: ${d.name}, ${d.country} (${d.region})
- Trip Length: ${ctx.tripDays} days · Travelers: ${ctx.travelers}
- Currency: ${cur.code} (${cur.symbol}, 1 USD = ${cur.rateFromUSD.toFixed(2)} ${cur.code})
- User's Goal Budget/Person: ${formatMoney(ctx.targetBudgetPerPerson, cur)}
- Current Estimated Total/Person: ${formatMoney(ctx.totalEstimatedCostPerPerson, cur)} (${
    ctx.totalEstimatedCostPerPerson <= ctx.targetBudgetPerPerson
      ? 'WITHIN BUDGET'
      : 'OVER BUDGET'
  })
- Expense Baseline (${cur.code}): Daily Total ${formatMoney(d.dailyCostEstimate, cur)}/day (Stay ${formatMoney(d.realExpenses.stayPerNight, cur)}/nt + Meals ${formatMoney(d.realExpenses.mealsPerDay, cur)}/d + Transit ${formatMoney(d.realExpenses.transitPerDay, cur)}/d) · Round-Trip Flight: ${
    ctx.includeFlight ? `Included (~${formatMoney(flightCost, cur)})` : 'OFF (Road/Train trip)'
  }
- Known Destination Sights: ${topSpots || 'None loaded'}
- Current Itinerary: ${itinerarySummary}

LIVE INTERNET GROUNDING FETCHED JUST NOW:
${liveWeb.summaryText || 'No external snippet available; stick to verified facts and state clearly if something requires checking official booking pages.'}

RESPONSE GUIDELINES:
1. Be concise, lively, well-structured (short bullet points + bold headings), ~100–240 words so it reads fast.
2. Never fabricate live ticket prices or train/flight schedules—state verified prices or realistic estimates clearly, and cite real conditions from the Live Internet Grounding above when relevant.
3. Convert prices into ${cur.code} (${cur.symbol}) so numbers match the user's app UI.
4. SYNC ACTIONS (OPTIONAL): Only when your answer recommends a specific city to switch to, specific activities/meals to add to their itinerary, or adjusting trip days/budget/flight toggle, append a compact JSON array inside <matey_actions>...</matey_actions> at the VERY END of your reply using ONLY these schemas:
   - {"type":"plan_city","city":"City Name"}
   - {"type":"add_itinerary","day":1,"title":"Place Name","timeOfDay":"Morning","costUSD":0,"category":"Culture","emoji":"🏛️"}
   - {"type":"set_days","days":3}
   - {"type":"set_budget","budgetNative":15000}
   - {"type":"toggle_flight","includeFlight":false}
   Limit to at most 4 actions and keep <matey_actions> valid JSON.`;
}

async function callOpenRouterModel(
  spec: ModelSpec,
  apiKey: string,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>
): Promise<{
  ok: boolean;
  status: number;
  content: string;
  citations: MateyCitation[];
  modelUsed: string;
  errorMsg?: string;
}> {
  const payload: Record<string, unknown> = {
    model: spec.id,
    messages,
    max_tokens: spec.maxTokens,
    temperature: 0.55,
  };
  if (spec.reasoningExcludeMinimal) {
    payload.reasoning = { exclude: true, effort: 'minimal' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
  const usingServerProxy = !apiKey;

  try {
    const res = await fetch(
      usingServerProxy ? SERVER_PROXY_ENDPOINT : OPENROUTER_ENDPOINT,
      {
        method: 'POST',
        signal: controller.signal,
        headers: usingServerProxy
          ? { 'Content-Type': 'application/json' }
          : {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
              'HTTP-Referer':
                typeof window !== 'undefined'
                  ? window.location.origin
                  : 'http://localhost:5173',
              'X-Title': 'TravelMate - Matey AI',
            },
        body: JSON.stringify(payload),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        ok: false,
        status: res.status,
        content: '',
        citations: [],
        modelUsed: spec.id,
        errorMsg: errText || `HTTP ${res.status}`,
      };
    }

    const data = await res.json();
    const choiceMsg = data?.choices?.[0]?.message;
    const rawContent =
      typeof choiceMsg?.content === 'string' ? choiceMsg.content.trim() : '';

    if (!rawContent) {
      return {
        ok: false,
        status: 502,
        content: '',
        citations: [],
        modelUsed: data?.model || spec.id,
        errorMsg: 'Empty completion content',
      };
    }

    return {
      ok: true,
      status: 200,
      content: rawContent,
      citations: extractOpenRouterCitations(choiceMsg),
      modelUsed: data?.model || spec.id,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      content: '',
      citations: [],
      modelUsed: spec.id,
      errorMsg: err instanceof Error ? err.message : 'Network error',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function askMateyAI(params: {
  prompt: string;
  history: MateyMessage[];
  context: MateyTripContext;
  languagePref: MateyLanguageCode;
  liveWebSearch: boolean;
}): Promise<{
  content: string;
  citations: MateyCitation[];
  actions: MateyAction[];
  modelUsed: string;
  webGrounded: boolean;
  cached: boolean;
}> {
  const { prompt, history, context, languagePref, liveWebSearch } = params;
  const trimmedPrompt = prompt.trim();
  if (!trimmedPrompt) {
    throw new Error('Please type a question for Matey AI.');
  }

  const cacheKey = JSON.stringify({
    p: trimmedPrompt.toLowerCase(),
    d: context.destination.id,
    days: context.tripDays,
    b: Math.round(context.targetBudgetPerPerson),
    c: context.currency.code,
    f: context.includeFlight,
    l: languagePref,
    w: liveWebSearch,
  });

  const cached = getCachedReply(cacheKey);
  if (cached) {
    return {
      content: cached.content,
      citations: cached.citations,
      actions: cached.actions,
      modelUsed: `${cached.modelUsed} (Cached)`,
      webGrounded: cached.webGrounded,
      cached: true,
    };
  }

  const apiKey = getApiKey();

  // Always fetch fast free real-time internet context (weather + clock + Wikipedia + Wikivoyage)
  const liveWeb = await fetchLiveInternetContext(trimmedPrompt, context);
  const systemPrompt = buildSystemPrompt(context, languagePref, liveWeb);

  const recentHistory = history.slice(-6).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }> = [
    { role: 'system', content: systemPrompt },
    ...recentHistory,
    { role: 'user', content: trimmedPrompt },
  ];

  // Try OpenRouter live :online model first if enabled, then seamlessly fall back to fast free models
  const candidates: ModelSpec[] = liveWebSearch
    ? [...ONLINE_MODELS, ...FREE_FAST_MODELS]
    : [...FREE_FAST_MODELS];

  let lastStatus = 0;
  let lastError = '';

  for (const spec of candidates) {
    const attempt = await callOpenRouterModel(spec, apiKey, messages);
    if (attempt.ok) {
      incrementQuotaCount();
      const { cleanContent, actions } = parseMateyResponse(
        attempt.content,
        context.tripDays
      );
      const mergedCitations = dedupeCitations([
        ...attempt.citations,
        ...liveWeb.citations,
      ]);
      const result: CachedReply = {
        content: cleanContent,
        citations: mergedCitations,
        actions,
        modelUsed: attempt.modelUsed,
        webGrounded:
          attempt.citations.length > 0 || liveWeb.citations.length > 0,
        ts: Date.now(),
      };
      saveCachedReply(cacheKey, result);
      return {
        ...result,
        cached: false,
      };
    }

    lastStatus = attempt.status;
    lastError = attempt.errorMsg || '';

    // Server proxy missing key (503 NO_SERVER_KEY) or unavailable locally (404) without client key
    if (
      !apiKey &&
      (attempt.status === 503 ||
        attempt.status === 404 ||
        attempt.errorMsg?.includes('NO_SERVER_KEY'))
    ) {
      throw new MateyMissingKeyError(
        'OpenRouter API key not configured on Vercel yet. Add OPENROUTER_API_KEY in Vercel Environment Variables (then Redeploy) or paste your free key below.'
      );
    }

    // On invalid key (401), fail immediately instead of retrying all fallbacks
    if (attempt.status === 401) {
      throw new MateyMissingKeyError(
        'OpenRouter API key was rejected (401 Unauthorized). Check or replace your key below.'
      );
    }
  }

  if (lastStatus === 429) {
    throw new Error(
      'Free AI rate limit reached right now. Wait a few seconds and try again!'
    );
  }
  throw new Error(
    lastError || 'Matey AI could not reach OpenRouter right now. Please retry.'
  );
}
