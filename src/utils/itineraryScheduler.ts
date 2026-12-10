import type {
  Destination,
  ItineraryItem,
  MustDoSpot,
  TimeOfDay,
} from '../types/travel';

export const COMFORTABLE_STOPS_PER_DAY = 3;
export const COMFORTABLE_HOURS_PER_DAY = 9;

const TIME_SLOT_ORDER: TimeOfDay[] = ['Morning', 'Afternoon', 'Evening'];

export function parseDurationHours(duration?: string): number {
  if (!duration) return 2;
  const lower = duration.toLowerCase();
  if (lower.includes('full day')) return 6;
  if (lower.includes('half day')) return 4;
  const hrMatch = lower.match(/(\d+(?:\.\d+)?)\s*(hr|hrs|hour|hours|h)\b/);
  if (hrMatch) return Math.min(8, Math.max(0.5, parseFloat(hrMatch[1])));
  const minMatch = lower.match(/(\d+)\s*(min|mins|minute)/);
  if (minMatch) return Math.max(0.5, Math.round((parseInt(minMatch[1], 10) / 60) * 2) / 2);
  return 2;
}

export function normalizeSpotTitle(title: string): string {
  return title
    .replace(/\s*\([^)]*\)\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function findScheduledSpotItem(
  itinerary: ItineraryItem[],
  spot: MustDoSpot
): ItineraryItem | undefined {
  const key = normalizeSpotTitle(spot.title);
  return itinerary.find((item) => normalizeSpotTitle(item.title) === key);
}

export interface ItineraryCapacityReport {
  totalStops: number;
  maxComfortableStops: number;
  totalHours: number;
  maxComfortableHours: number;
  overloadedDays: number[];
  isOverCapacity: boolean;
  excessStops: number;
  recommendedMinDays: number;
}

export function analyzeItineraryCapacity(
  items: ItineraryItem[],
  tripDays: number
): ItineraryCapacityReport {
  const safeDays = Math.max(1, tripDays);
  const perDayCount: Record<number, number> = {};
  const perDayHours: Record<number, number> = {};

  for (let d = 1; d <= safeDays; d++) {
    perDayCount[d] = 0;
    perDayHours[d] = 0;
  }

  let totalHours = 0;
  for (const item of items) {
    const day = Math.min(Math.max(1, item.day), safeDays);
    const hrs = parseDurationHours(item.duration);
    perDayCount[day] = (perDayCount[day] || 0) + 1;
    perDayHours[day] = (perDayHours[day] || 0) + hrs;
    totalHours += hrs;
  }

  const overloadedDays: number[] = [];
  for (let d = 1; d <= safeDays; d++) {
    if (
      perDayCount[d] > COMFORTABLE_STOPS_PER_DAY ||
      perDayHours[d] > COMFORTABLE_HOURS_PER_DAY
    ) {
      overloadedDays.push(d);
    }
  }

  const maxComfortableStops = safeDays * COMFORTABLE_STOPS_PER_DAY;
  const maxComfortableHours = safeDays * COMFORTABLE_HOURS_PER_DAY;
  const totalStops = items.length;
  const isOverCapacity =
    totalStops > maxComfortableStops ||
    totalHours > maxComfortableHours ||
    overloadedDays.length > 0;

  const recommendedMinDays = Math.min(
    14,
    Math.max(
      safeDays,
      Math.ceil(
        Math.max(
          totalStops / COMFORTABLE_STOPS_PER_DAY,
          totalHours / COMFORTABLE_HOURS_PER_DAY
        )
      )
    )
  );

  return {
    totalStops,
    maxComfortableStops,
    totalHours: Math.round(totalHours * 10) / 10,
    maxComfortableHours,
    overloadedDays,
    isOverCapacity,
    excessStops: Math.max(0, totalStops - maxComfortableStops),
    recommendedMinDays,
  };
}

function getDayStats(items: ItineraryItem[], day: number) {
  const dayItems = items.filter((i) => i.day === day);
  const hours = dayItems.reduce((s, i) => s + parseDurationHours(i.duration), 0);
  const usedSlots = new Set(dayItems.map((i) => i.timeOfDay));
  return { count: dayItems.length, hours, usedSlots };
}

/**
 * Picks the least-loaded day & natural TimeOfDay slot across 1..tripDays
 * so added activities distribute smoothly rather than piling onto Day 1.
 */
export function pickBestDayAndSlot(
  items: ItineraryItem[],
  tripDays: number,
  preferredSlot: TimeOfDay,
  duration?: string
): { day: number; timeOfDay: TimeOfDay; fitsComfortably: boolean } {
  const safeDays = Math.max(1, tripDays);
  const hrsToAdd = parseDurationHours(duration);

  const candidates = Array.from({ length: safeDays }, (_, i) => {
    const day = i + 1;
    const stats = getDayStats(items, day);
    return {
      day,
      ...stats,
      hasPreferredOpen: !stats.usedSlots.has(preferredSlot),
      hasAnyOpen: stats.usedSlots.size < 3,
      underCap:
        stats.count < COMFORTABLE_STOPS_PER_DAY &&
        stats.hours + hrsToAdd <= COMFORTABLE_HOURS_PER_DAY,
    };
  });

  // 1) Comfortable day with preferred time-of-day open
  const bestPref = candidates
    .filter((c) => c.underCap && c.hasPreferredOpen)
    .sort((a, b) => a.count - b.count || a.hours - b.hours || a.day - b.day)[0];
  if (bestPref) {
    return { day: bestPref.day, timeOfDay: preferredSlot, fitsComfortably: true };
  }

  // 2) Comfortable day with any open slot (Morning/Afternoon/Evening)
  const bestAny = candidates
    .filter((c) => c.underCap && c.hasAnyOpen)
    .sort((a, b) => a.count - b.count || a.hours - b.hours || a.day - b.day)[0];
  if (bestAny) {
    const openSlot =
      TIME_SLOT_ORDER.find((s) => !bestAny.usedSlots.has(s)) || preferredSlot;
    return { day: bestAny.day, timeOfDay: openSlot, fitsComfortably: true };
  }

  // 3) Least-loaded day even if capacity is exceeded (trigger warning in UI)
  const leastLoaded = [...candidates].sort(
    (a, b) => a.count - b.count || a.hours - b.hours || a.day - b.day
  )[0];
  const fallbackSlot =
    TIME_SLOT_ORDER.find((s) => !leastLoaded.usedSlots.has(s)) || preferredSlot;

  return {
    day: leastLoaded.day,
    timeOfDay: fallbackSlot,
    fitsComfortably: false,
  };
}

/**
 * Evenly redistributes all scheduled activities across 1..tripDays,
 * preserving preferred TimeOfDay slots when open and sorting chronologically.
 */
export function rebalanceItineraryAcrossDays(
  items: ItineraryItem[],
  tripDays: number
): ItineraryItem[] {
  const safeDays = Math.max(1, tripDays);
  const slotWeight = (s: TimeOfDay) => TIME_SLOT_ORDER.indexOf(s);

  const sorted = [...items].sort((a, b) => {
    if (a.day !== b.day) return a.day - b.day;
    return slotWeight(a.timeOfDay) - slotWeight(b.timeOfDay);
  });

  const assigned: ItineraryItem[] = [];
  for (const item of sorted) {
    const placement = pickBestDayAndSlot(
      assigned,
      safeDays,
      item.timeOfDay,
      item.duration
    );
    assigned.push({
      ...item,
      day: placement.day,
      timeOfDay: placement.timeOfDay,
    });
  }

  return assigned.sort(
    (a, b) => a.day - b.day || slotWeight(a.timeOfDay) - slotWeight(b.timeOfDay)
  );
}

/**
 * Builds an initial balanced, realistic itinerary up to comfortable trip capacity
 * (3 activities/day max), prioritizing Major Activities so no overflow junk is auto-created.
 */
export function buildBalancedDefaultItinerary(
  dest: Destination,
  days: number
): ItineraryItem[] {
  const safeDays = Math.max(1, days);
  const maxDefaultStops = safeDays * COMFORTABLE_STOPS_PER_DAY;
  const prioritized = [...dest.mustDo].sort((a, b) => {
    const majorDiff = (b.isMajorActivity ? 1 : 0) - (a.isMajorActivity ? 1 : 0);
    if (majorDiff !== 0) return majorDiff;
    return 0;
  });

  const chosen = prioritized.slice(0, maxDefaultStops);
  const items: ItineraryItem[] = [];

  chosen.forEach((spot, idx) => {
    const placement = pickBestDayAndSlot(
      items,
      safeDays,
      spot.timeOfDay,
      spot.duration
    );
    items.push({
      id: `${dest.id}-init-${idx}-${Date.now()}`,
      day: placement.day,
      title: spot.title,
      timeOfDay: placement.timeOfDay,
      duration: spot.duration,
      cost: spot.cost ?? 0,
      officialTicket: spot.officialTicket,
      category: spot.category,
      emoji: spot.emoji,
      booked: idx === 0,
      notes: spot.tip,
      mapsUrl:
        spot.mapsUrl ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${spot.title}, ${dest.name}, ${dest.country}`
        )}`,
    });
  });

  const slotWeight = (s: TimeOfDay) => TIME_SLOT_ORDER.indexOf(s);
  return items.sort(
    (a, b) => a.day - b.day || slotWeight(a.timeOfDay) - slotWeight(b.timeOfDay)
  );
}
