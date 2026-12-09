import { computeCityExpenseBaseline } from '../data/countryBaselines';
import type {
  ActivityCategory,
  ContinentRegion,
  CurrencyCode,
  Destination,
  GlobalCityHit,
  LiveWeather,
  MustDoSpot,
  TimeOfDay,
} from '../types/travel';

const WMO_DESCRIPTIONS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Dense drizzle',
  61: 'Light rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Light snow',
  73: 'Snowfall',
  75: 'Heavy snow',
  80: 'Rain showers',
  81: 'Heavy showers',
  95: 'Thunderstorm',
};

const EXTRA_USD_RATES: Record<string, number> = {
  czk: 23.2,
  kč: 23.2,
  sgd: 1.34,
  's$': 1.34,
  thb: 34.5,
  '฿': 34.5,
  chf: 0.88,
  aed: 3.67,
  aud: 1.53,
  cad: 1.39,
  nzd: 1.68,
  zar: 18.1,
  brl: 5.7,
  'r$': 5.7,
  krw: 1380,
  '₩': 1380,
  pln: 4.0,
  zł: 4.0,
  huf: 375,
  try: 34.5,
  '₺': 34.5,
  mxn: 20.1,
  mad: 10.0,
  hkd: 7.78,
  twd: 32.2,
  myr: 4.42,
  idr: 15800,
  vnd: 25400,
  php: 58.5,
  nok: 11.0,
  sek: 10.8,
  dkk: 6.9,
  isk: 138,
};

/**
 * Extract real hotel & restaurant prices from Wikivoyage == Sleep == and == Eat == sections
 * to compute city-specific stayPerNight and mealsPerDay overrides when available.
 */
function extractLiveStayAndMeals(
  wikitext: string,
  fxRates: Partial<Record<CurrencyCode, number>>
): { stayOverride: number | null; mealsOverride: number | null } {
  if (!wikitext) return { stayOverride: null, mealsOverride: null };

  const sleepPrices: number[] = [];
  const eatPrices: number[] = [];
  const templateRegex = /\{\{\s*(sleep|eat)\s*\|([\s\S]{10,900}?)\}\}/gi;
  let m: RegExpExecArray | null;

  while ((m = templateRegex.exec(wikitext)) !== null) {
    const kind = m[1].toLowerCase();
    const body = m[2];
    const priceMatch = body.match(/\|\s*price\s*=\s*([^|\n}]+)/i);
    if (!priceMatch) continue;
    const parsed = parsePriceToUSD(cleanWikiText(priceMatch[1]), fxRates);
    if (parsed.cost === null || parsed.cost <= 0) continue;
    if (kind === 'sleep' && parsed.cost >= 8 && parsed.cost <= 600) {
      sleepPrices.push(parsed.cost);
    } else if (kind === 'eat' && parsed.cost >= 2 && parsed.cost <= 150) {
      eatPrices.push(parsed.cost);
    }
  }

  const median = (arr: number[]) => {
    if (arr.length < 3) return null;
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  };

  const stayMedian = median(sleepPrices);
  const mealMedian = median(eatPrices);

  return {
    stayOverride: stayMedian,
    mealsOverride: mealMedian !== null ? Math.round(mealMedian * 2.2) : null,
  };
}

const liveCityCache = new Map<string, Destination>();

async function fetchWithTimeout(
  url: string,
  timeoutMs = 7000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function searchGlobalCities(
  query: string
): Promise<GlobalCityHit[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    clean
  )}&count=8&language=en&format=json`;
  const res = await fetchWithTimeout(url, 6000);
  if (!res.ok) return [];
  const data = (await res.json()) as { results?: GlobalCityHit[] };
  return (data.results || []).filter((r) => r.name && r.country);
}

export async function fetchLiveExchangeRates(): Promise<
  Partial<Record<CurrencyCode, number>>
> {
  try {
    const res = await fetchWithTimeout(
      'https://open.er-api.com/v6/latest/USD',
      6000
    );
    if (!res.ok) return {};
    const data = (await res.json()) as {
      rates?: Partial<Record<CurrencyCode, number>>;
    };
    return data.rates || {};
  } catch {
    return {};
  }
}

export async function fetchLiveWeather(
  lat: number,
  lon: number
): Promise<LiveWeather | null> {
  try {
    const res = await fetchWithTimeout(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m,weather_code&timezone=auto`,
      6000
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        wind_speed_10m?: number;
        weather_code?: number;
      };
    };
    if (!data.current || data.current.temperature_2m === undefined) return null;
    const code = data.current.weather_code ?? 0;
    return {
      tempC: Math.round(data.current.temperature_2m),
      windKmh: Math.round(data.current.wind_speed_10m ?? 0),
      description: WMO_DESCRIPTIONS[code] || 'Fair weather',
    };
  } catch {
    return null;
  }
}

function inferRegion(lat: number, lon: number): ContinentRegion {
  if (lon < -30) return 'Americas';
  if (lon > 110 && lat < -10) return 'Oceania';
  if (lat >= 35 && lon >= -15 && lon <= 45) return 'Europe';
  if (lon >= -20 && lon <= 62 && lat < 36) return 'Africa & Middle East';
  return 'Asia';
}

function cleanWikiText(raw: string): string {
  return raw
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/\[https?:\/\/[^\s\]]+\s*([^\]]*)\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

interface RawListing {
  kind: 'see' | 'do' | 'eat';
  fields: Record<string, string>;
}

/**
 * Extract wikitext slices belonging ONLY to == See ==, == Do ==, and == Eat == sections
 * so Get in / Get around / Sleep / Taxi / Ferry listings are never treated as attractions.
 */
function extractTourismSections(
  wikitext: string
): Array<{ sectionKind: 'see' | 'do' | 'eat'; text: string }> {
  if (!wikitext) return [];
  const headingRegex = /^==\s*([^=\n]+?)\s*==\s*$/gm;
  const headings: Array<{ title: string; index: number; endOfLine: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = headingRegex.exec(wikitext)) !== null) {
    headings.push({
      title: m[1].trim().toLowerCase(),
      index: m.index,
      endOfLine: m.index + m[0].length,
    });
  }
  if (headings.length === 0) return [{ sectionKind: 'see', text: wikitext }];

  const chunks: Array<{ sectionKind: 'see' | 'do' | 'eat'; text: string }> = [];
  for (let idx = 0; idx < headings.length; idx++) {
    const h = headings[idx];
    if (
      h.title === 'see' ||
      h.title === 'do' ||
      h.title === 'eat' ||
      h.title.startsWith('see ') ||
      h.title.startsWith('do ')
    ) {
      const nextIdx =
        idx + 1 < headings.length ? headings[idx + 1].index : wikitext.length;
      const sectionKind: 'see' | 'do' | 'eat' =
        h.title === 'eat' ? 'eat' : h.title.startsWith('do') ? 'do' : 'see';
      chunks.push({ sectionKind, text: wikitext.slice(h.endOfLine, nextIdx) });
    }
  }
  return chunks;
}

/**
 * Balanced-brace parser for Wikivoyage {{see|...}}, {{do|...}}, {{eat|...}}
 * Guards against unclosed templates bleeding across bullet items or section headers.
 */
function extractWikivoyageListings(wikitext: string): RawListing[] {
  const results: RawListing[] = [];
  const sections = extractTourismSections(wikitext);
  for (const { sectionKind, text: scoped } of sections) {
    const startRegex = /\{\{\s*(see|do|eat|listing|marker)\s*\|/gi;
    let match: RegExpExecArray | null;

    while ((match = startRegex.exec(scoped)) !== null) {
      const rawKind = match[1].toLowerCase();
      const startIdx = match.index + match[0].length;
      let depth = 2;
      let i = startIdx;

      while (i < scoped.length && depth > 0 && i - startIdx < 2400) {
        if (
          scoped[i] === '\n' &&
          (scoped.startsWith('\n==', i) ||
            /^\n\*\s*\{\{\s*(see|do|eat|sleep|drink|buy|listing)/i.test(
              scoped.slice(i, i + 30)
            ))
        ) {
          break;
        }
        if (scoped[i] === '{' && scoped[i + 1] === '{') {
          depth += 2;
          i += 2;
          continue;
        }
        if (scoped[i] === '}' && scoped[i + 1] === '}') {
          depth -= 2;
          if (depth <= 0) break;
          i += 2;
          continue;
        }
        i += 1;
      }

      const body = scoped.slice(startIdx, i);
      const fields: Record<string, string> = {};

      let braceDepth = 0;
      let bracketDepth = 0;
      let tokenStart = 0;
      const parts: string[] = [];

      for (let j = 0; j < body.length; j++) {
        const ch = body[j];
        const next = body[j + 1];
        if (ch === '{' && next === '{') {
          braceDepth += 2;
          j++;
        } else if (ch === '}' && next === '}') {
          braceDepth = Math.max(0, braceDepth - 2);
          j++;
        } else if (ch === '[' && next === '[') {
          bracketDepth += 2;
          j++;
        } else if (ch === ']' && next === ']') {
          bracketDepth = Math.max(0, bracketDepth - 2);
          j++;
        } else if (ch === '|' && braceDepth === 0 && bracketDepth === 0) {
          parts.push(body.slice(tokenStart, j));
          tokenStart = j + 1;
        }
      }
      parts.push(body.slice(tokenStart));

      for (const part of parts) {
        const eqIdx = part.indexOf('=');
        if (eqIdx === -1) continue;
        const key = part.slice(0, eqIdx).trim().toLowerCase();
        const val = cleanWikiText(part.slice(eqIdx + 1));
        if (key && val) {
          fields[key] = val;
        }
      }

      const typeField = (
        fields.type ||
        (rawKind === 'listing' ? sectionKind : rawKind)
      ).toLowerCase();
      const kind: 'see' | 'do' | 'eat' =
        typeField === 'eat' ? 'eat' : typeField === 'do' ? 'do' : 'see';

      if (
        fields.name &&
        (rawKind !== 'marker' || fields.type === 'see' || fields.type === 'do')
      ) {
        results.push({ kind, fields });
      }
    }
  }

  return results;
}

function parsePriceToUSD(
  priceStr: string,
  fxRates: Partial<Record<CurrencyCode, number>>
): { cost: number | null; label: string } {
  const clean = priceStr.trim();
  if (!clean) {
    return { cost: null, label: 'Check Official Gate / Map' };
  }
  const lower = clean.toLowerCase();

  // Check for paid adult/standard numbers BEFORE checking "free" (e.g. "€18, free 1st Sunday")
  const paidNumMatch = clean.match(
    /(?:€|£|¥|₹|\$|s\$|r\$|kč|฿|zł|₺|eur|gbp|usd|inr|jpy|czk|sgd|thb|chf|aed|aud|cad|nzd|zar|brl|krw|pln|huf|try|mxn|mad|hkd|twd|myr|idr|vnd|php|nok|sek|dkk|isk)\s*(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*(?:€|£|¥|₹|\$|kč|฿|zł|₺|eur|gbp|usd|inr|jpy|czk|sgd|thb|chf|aed|aud|cad|nzd|zar|brl|krw|pln|huf|try|mxn|mad|hkd|twd|myr|idr|vnd|php|nok|sek|dkk|isk)/i
  );

  if (!paidNumMatch) {
    if (
      lower === 'free' ||
      lower.startsWith('free ') ||
      lower.includes('free entry') ||
      lower.includes('free admission') ||
      lower.includes('no fee')
    ) {
      return { cost: 0, label: 'FREE Entry' };
    }
    return {
      cost: null,
      label: clean.length > 44 ? `${clean.slice(0, 41)}...` : clean,
    };
  }

  const rawNum = paidNumMatch[1] || paidNumMatch[2];
  const amount = parseFloat(rawNum.replace(',', ''));
  if (Number.isNaN(amount)) {
    return { cost: null, label: clean.slice(0, 44) };
  }

  const eurRate = fxRates.EUR || 0.92;
  const gbpRate = fxRates.GBP || 0.79;
  const jpyRate = fxRates.JPY || 152;
  const inrRate = fxRates.INR || 84;

  let usd: number | null = null;
  if (clean.includes('€') || /\beur\b/i.test(clean)) {
    usd = Math.round(amount / eurRate);
  } else if (clean.includes('£') || /\bgbp\b/i.test(clean)) {
    usd = Math.round(amount / gbpRate);
  } else if (clean.includes('¥') || /\bjpy\b/i.test(clean)) {
    usd = Math.round(amount / jpyRate);
  } else if (
    clean.includes('₹') ||
    /\binr\b/i.test(clean) ||
    /\brs\.?\s*\d/i.test(clean)
  ) {
    usd = Math.round(amount / inrRate);
  } else if (/\bus\$|\busd\b/i.test(clean)) {
    usd = Math.round(amount);
  } else {
    for (const [token, rate] of Object.entries(EXTRA_USD_RATES)) {
      if (lower.includes(token)) {
        usd = Math.round(amount / rate);
        break;
      }
    }
    if (usd === null && clean.includes('$')) {
      usd = Math.round(amount);
    }
  }

  return {
    cost: usd !== null && usd >= 0 && usd < 5000 ? usd : null,
    label: clean.length > 48 ? `${clean.slice(0, 45)}...` : clean,
  };
}

function guessEmojiAndCategory(
  kind: 'see' | 'do' | 'eat',
  title: string,
  desc: string
): { emoji: string; category: ActivityCategory; timeOfDay: TimeOfDay } {
  const txt = `${title} ${desc}`.toLowerCase();
  if (
    kind === 'eat' ||
    /\b(restaurant|food|market|cafe|café|ramen|tapas|bistro|dining|bakery)\b/.test(
      txt
    )
  ) {
    return { emoji: '🍽️', category: 'Food', timeOfDay: 'Evening' };
  }
  if (/\b(museum|gallery|art|exhibit)\b/.test(txt)) {
    return { emoji: '🖼️', category: 'Culture', timeOfDay: 'Afternoon' };
  }
  if (
    /\b(cathedral|church|basilica|temple|mosque|shrine|synagogue|pantheon|forum)\b/.test(
      txt
    )
  ) {
    return { emoji: '🏛️', category: 'Culture', timeOfDay: 'Morning' };
  }
  if (/\b(park|garden|botanical|lake|mountain|nature|waterfall)\b/.test(txt)) {
    return { emoji: '🌿', category: 'Nature', timeOfDay: 'Morning' };
  }
  if (/\b(beach|coast|bay|sea|island)\b/.test(txt)) {
    return { emoji: '🏖️', category: 'Beach', timeOfDay: 'Afternoon' };
  }
  if (
    /\b(castle|palace|fort|citadel|tower|monument|bridge|clock|colosseum|amphitheatre|theatre|theater|prison|arch)\b/.test(
      txt
    )
  ) {
    return { emoji: '🏛️', category: 'Sightseeing', timeOfDay: 'Morning' };
  }
  if (kind === 'do' || /\b(tour|cruise|hike|kayak|walk|cable)\b/.test(txt)) {
    return { emoji: '🥾', category: 'Adventure', timeOfDay: 'Afternoon' };
  }
  return { emoji: '📍', category: 'Sightseeing', timeOfDay: 'Afternoon' };
}

function isGoodPhotoUrl(url?: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return (
    !lower.includes('.svg') &&
    !lower.includes('flag_of') &&
    !lower.includes('coat_of_arms') &&
    !lower.includes('location_map') &&
    !lower.includes('locator')
  );
}

async function fetchWikivoyagePage(
  pageTitle: string
): Promise<{ wikitext: string; links: string[] }> {
  try {
    const res = await fetchWithTimeout(
      `https://en.wikivoyage.org/w/api.php?action=parse&page=${encodeURIComponent(
        pageTitle
      )}&prop=wikitext|links&redirects=1&format=json&origin=*`,
      7000
    );
    if (!res.ok) return { wikitext: '', links: [] };
    const data = (await res.json()) as {
      parse?: {
        wikitext?: { '*': string };
        links?: Array<{ '*': string }>;
      };
    };
    const wikitext = data.parse?.wikitext?.['*'] || '';
    const links = (data.parse?.links || []).map((l) => l['*']).filter(Boolean);
    return { wikitext, links };
  } catch {
    return { wikitext: '', links: [] };
  }
}

export async function buildRealGlobalDestination(
  hit: GlobalCityHit,
  fxRates: Partial<Record<CurrencyCode, number>>
): Promise<Destination> {
  const cacheKey = `${hit.name.toLowerCase()}|${hit.country.toLowerCase()}`;
  const cached = liveCityCache.get(cacheKey);
  if (cached) return cached;

  const city = hit.name;
  const country = hit.country;
  const lat = hit.latitude;
  const lon = hit.longitude;
  const region = inferRegion(lat, lon);

  // Keep Wikimedia calls minimal & fast (only 3 parallel calls total)
  const [wikiCityRes, wvRootRes, wikiGeoRes, weatherRes] =
    await Promise.allSettled([
      fetchWithTimeout(
        `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
          city
        )}&prop=pageimages|extracts|description&exintro=1&explaintext=1&exsentences=3&pithumbsize=500&redirects=1&format=json&origin=*`,
        7000
      ).then((r) => (r.ok ? r.json() : null)),
      fetchWikivoyagePage(city),
      fetchWithTimeout(
        `https://en.wikipedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${lat}|${lon}&ggsradius=10000&ggslimit=25&prop=pageimages|description|extracts&exintro=1&explaintext=1&exsentences=1&pithumbsize=500&format=json&origin=*`,
        7000
      ).then((r) => (r.ok ? r.json() : null)),
      fetchLiveWeather(lat, lon),
    ]);

  const wikiCityData =
    wikiCityRes.status === 'fulfilled' ? wikiCityRes.value : null;
  const wikiCityPage = wikiCityData?.query?.pages
    ? (Object.values(wikiCityData.query.pages)[0] as {
        title?: string;
        description?: string;
        extract?: string;
        thumbnail?: { source?: string };
      })
    : null;

  const wvRoot =
    wvRootRes.status === 'fulfilled'
      ? wvRootRes.value
      : { wikitext: '', links: [] };

  let allListings = extractWikivoyageListings(wvRoot.wikitext);

  // If root Wikivoyage page has fewer than 5 'see' landmarks (e.g. splits into districts), fetch top 2 landmark districts
  const seeCount = allListings.filter(
    (l) => l.kind === 'see' && !/pass|card|tour/i.test(l.fields.name || '')
  ).length;
  if (seeCount < 5) {
    const subpages = wvRoot.links
      .filter((l) => l.startsWith(`${city}/`) && !/get in|sleep|drink/i.test(l))
      .sort((a, b) => {
        const score = (s: string) =>
          /marina bay|old town|hrad|centro|center|central|fort|coloss|historic|sentosa|eixample/i.test(
            s
          )
            ? 0
            : 1;
        return score(a) - score(b);
      })
      .slice(0, 2);

    if (subpages.length > 0) {
      const subResults = await Promise.allSettled(
        subpages.map((sp) => fetchWikivoyagePage(sp))
      );
      for (const sr of subResults) {
        if (sr.status === 'fulfilled') {
          allListings = allListings.concat(
            extractWikivoyageListings(sr.value.wikitext)
          );
        }
      }
    }
  }

  const geoPages: Array<{
    pageid: number;
    title: string;
    description?: string;
    extract?: string;
    thumbnail?: { source?: string };
  }> =
    wikiGeoRes.status === 'fulfilled' && wikiGeoRes.value?.query?.pages
      ? Object.values(wikiGeoRes.value.query.pages)
      : [];

  const liveWeather =
    weatherRes.status === 'fulfilled' ? weatherRes.value : null;

  // Choose real photo (skip SVGs / flags, fallback to Openverse)
  let imageUrl = '';
  if (isGoodPhotoUrl(wikiCityPage?.thumbnail?.source)) {
    imageUrl = wikiCityPage!.thumbnail!.source!;
  }
  if (!imageUrl) {
    const goodGeo = geoPages.find((p) => isGoodPhotoUrl(p.thumbnail?.source));
    imageUrl = goodGeo?.thumbnail?.source || '';
  }
  if (!imageUrl) {
    try {
      const ov = await fetchWithTimeout(
        `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
          `${city} ${country} skyline landmark`
        )}&page_size=2`,
        5000
      ).then((r) => (r.ok ? r.json() : null));
      if (ov?.results?.[0]?.thumbnail || ov?.results?.[0]?.url) {
        imageUrl = ov.results[0].thumbnail || ov.results[0].url;
      }
    } catch {
      // Ignore fallback error
    }
  }

  // Filter out commercial info booths / generic bus tours / taxis / passes
  const skipListingRegex =
    /punto informativo|tourist info|information center|big bus|city sightseeing|hop-on|comitato|city tour|taxi|radiotaxi|ferry|moto|scooter|rental|rent a |shuttle|airline|bus line|transfer|visitor pass|cool pass|city pass|welcome card/i;

  const spots: MustDoSpot[] = [];
  const seenNames = new Set<string>();
  let eatCount = 0;

  const sortedListings = [...allListings].sort((a, b) => {
    const aScore = (a.kind === 'see' ? 6 : a.kind === 'do' ? 3 : 0) + (a.fields.price ? 3 : 0);
    const bScore = (b.kind === 'see' ? 6 : b.kind === 'do' ? 3 : 0) + (b.fields.price ? 3 : 0);
    return bScore - aScore;
  });

  for (const item of sortedListings) {
    if (spots.length >= 8) break;
    if (item.kind === 'eat') {
      if (eatCount >= 2) continue;
      eatCount++;
    }
    const name = item.fields.name;
    if (!name || name.length < 3) continue;
    const lowerName = name.toLowerCase();
    if (skipListingRegex.test(lowerName)) continue;
    if (seenNames.has(lowerName)) continue;
    seenNames.add(lowerName);

    const parsedPrice = parsePriceToUSD(item.fields.price || '', fxRates);
    const desc = item.fields.content || '';
    const meta = guessEmojiAndCategory(item.kind, name, desc);

    spots.push({
      id: `live-wv-${spots.length}-${Date.now()}`,
      title: name,
      timeOfDay: meta.timeOfDay,
      duration: item.kind === 'eat' ? '1.5 hrs' : '2 hrs',
      cost: parsedPrice.cost,
      officialTicket: parsedPrice.label,
      isMajorActivity: item.kind !== 'eat' && spots.length < 4,
      category: meta.category,
      emoji: meta.emoji,
      tip:
        desc.slice(0, 140) ||
        (item.fields.hours
          ? `Hours: ${item.fields.hours}`
          : `Verified ${item.kind} place in ${city}.`),
      address: item.fields.address || undefined,
      hours: item.fields.hours || undefined,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${name}, ${city}, ${country}`
      )}`,
    });
  }

  // Enrich with real Wikipedia geosearch places (skip administrative/transit noise in title)
  const skipWikiTitle =
    /^(list of|lists of|tourism in|outline of|history of|geography of)|electoral|constituency|metro station|mrt station|railway station|tram stop|bus station|embassy of/i;
  const preferLandmarkRegex =
    /museum|palace|cathedral|basilica|church|temple|mosque|shrine|park|garden|tower|monument|bridge|square|quarter|market|fort|castle|beach|citadel|opera|zoo|aquarium|observatory|gallery|clock|library|memorial|stadium|arch|gate|monastery|reservoir|theatre|theater|island|bay|harbour|harbor|fountain|piazza|plaza|synagogue|ruins/i;

  // Pass 1: Landmark keyword matches
  for (const page of geoPages) {
    if (spots.length >= 8) break;
    const title = page.title;
    const desc = page.description || page.extract || '';
    if (!title || skipWikiTitle.test(title)) continue;
    if (title.toLowerCase() === city.toLowerCase()) continue;
    if (seenNames.has(title.toLowerCase())) continue;
    if (!preferLandmarkRegex.test(`${title} ${desc}`)) continue;
    seenNames.add(title.toLowerCase());

    const meta = guessEmojiAndCategory('see', title, desc);
    spots.push({
      id: `live-wiki-${page.pageid}`,
      title,
      timeOfDay: meta.timeOfDay,
      duration: '2 hrs',
      cost: null,
      officialTicket: 'See Google Maps / Gate',
      isMajorActivity: spots.length < 4,
      category: meta.category,
      emoji: meta.emoji,
      tip: desc || `Landmark in ${city}.`,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${title}, ${city}, ${country}`
      )}`,
    });
  }

  // Pass 2: If fewer than 4 spots found, include notable geo places with descriptions
  for (const page of geoPages) {
    if (spots.length >= 6) break;
    const title = page.title;
    const desc = page.description || page.extract || '';
    if (!title || !desc || skipWikiTitle.test(title)) continue;
    if (title.toLowerCase() === city.toLowerCase()) continue;
    if (seenNames.has(title.toLowerCase())) continue;
    seenNames.add(title.toLowerCase());

    const meta = guessEmojiAndCategory('see', title, desc);
    spots.push({
      id: `live-wiki2-${page.pageid}`,
      title,
      timeOfDay: meta.timeOfDay,
      duration: '2 hrs',
      cost: null,
      officialTicket: 'See Google Maps / Gate',
      isMajorActivity: spots.length < 4,
      category: meta.category,
      emoji: meta.emoji,
      tip: desc,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${title}, ${city}, ${country}`
      )}`,
    });
  }

  const { stayOverride, mealsOverride } = extractLiveStayAndMeals(
    wvRoot.wikitext,
    fxRates
  );

  const expenseBundle = computeCityExpenseBaseline({
    countryCode: hit.country_code,
    region,
    population: hit.population,
    liveStayOverride: stayOverride,
    liveMealsOverride: mealsOverride,
  });

  const description =
    wikiCityPage?.extract ||
    `${city} (${hit.admin1 ? `${hit.admin1}, ` : ''}${country}) — real landmarks, weather & interactive Google Map.`;

  const id = `live-${city.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${hit.id}`;

  const result: Destination = {
    id,
    name: city,
    country,
    region,
    coordinates: { lat, lon },
    tagline:
      wikiCityPage?.description ||
      `${hit.admin1 ? `${hit.admin1}, ` : ''}${country} · Live Travel Guide`,
    description,
    vibes: ['Culture', 'Foodie', 'Adventure'],
    bestSeason: liveWeather
      ? `Now: ${liveWeather.tempC}°C (${liveWeather.description})`
      : 'Check forecast',
    recommendedDays: 4,
    dailyCostEstimate: expenseBundle.dailyCostEstimate,
    flightEstimate: expenseBundle.flightEstimate,
    realExpenses: expenseBundle.realExpenses,
    rating: 4.8,
    accentBg: 'bg-sky-100',
    accentBadge: 'bg-sky-300',
    imageUrl,
    illustrationType: 'santorini',
    stampCode: `${hit.country_code || 'GLB'}-${String(hit.id).slice(-2)}`,
    isLiveResult: true,
    liveWeather: liveWeather || undefined,
    mustDo: spots,
    moneySavingTips: [
      `Check ${city} transit day passes on Google Maps before buying single fares.`,
      'Book official timed monument tickets online ahead to skip gate markups.',
      'Group nearby sights by neighborhood to cut transit time & cost.',
    ],
    packingEssentials: [
      'Offline Google Maps area downloaded',
      'Comfortable walking shoes & power bank',
      'Digital tickets & travel adapter',
    ],
  };

  liveCityCache.set(cacheKey, result);
  return result;
}
