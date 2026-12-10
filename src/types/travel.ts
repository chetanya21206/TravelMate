export type DestinationVibe =
  | 'Foodie'
  | 'Adventure'
  | 'Beach'
  | 'Culture'
  | 'Nature'
  | 'Budget'
  | 'Cozy'
  | 'Romance';

export type ContinentRegion =
  | 'Asia'
  | 'Europe'
  | 'Americas'
  | 'Africa & Middle East'
  | 'Oceania';

export type IllustrationType =
  | 'kyoto'
  | 'santorini'
  | 'bali'
  | 'zermatt'
  | 'marrakech'
  | 'reykjavik'
  | 'cusco'
  | 'amalfi';

export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening';

export type ActivityCategory =
  | 'Sightseeing'
  | 'Food'
  | 'Adventure'
  | 'Chill'
  | 'Transit'
  | 'Nature'
  | 'Culture'
  | 'Beach';

export interface MustDoSpot {
  id: string;
  title: string;
  timeOfDay: TimeOfDay;
  duration: string;
  cost: number | null; // Real USD equivalent per person, or null if gate price unconfirmed
  officialTicket: string; // Real local currency / official gate rate
  isMajorActivity?: boolean;
  category: ActivityCategory;
  emoji: string;
  tip: string;
  address?: string;
  hours?: string;
  mapsUrl?: string;
}

export interface RealExpenseBaseline {
  stayPerNight: number; // USD mid-range stay
  mealsPerDay: number; // USD daily meals
  transitPerDay: number; // USD local transit pass/rides
  localCurrencyNote: string;
  expenseSource?: string;
}

export interface Coordinates {
  lat: number;
  lon: number;
}

export interface LiveWeather {
  tempC: number;
  windKmh: number;
  description: string;
}

export interface Destination {
  id: string;
  name: string;
  country: string;
  region: ContinentRegion;
  coordinates: Coordinates;
  tagline: string;
  description: string;
  vibes: DestinationVibe[];
  bestSeason: string;
  recommendedDays: number;
  dailyCostEstimate: number; // USD per person/day (stay + meals + transit)
  flightEstimate: number; // USD roundtrip baseline
  realExpenses: RealExpenseBaseline;
  rating: number;
  accentBg: string;
  accentBadge: string;
  imageUrl: string;
  illustrationType: IllustrationType;
  mustDo: MustDoSpot[];
  moneySavingTips: string[];
  packingEssentials: string[];
  stampCode: string;
  isLiveResult?: boolean;
  liveWeather?: LiveWeather;
}

export interface ItineraryItem {
  id: string;
  day: number;
  title: string;
  timeOfDay: TimeOfDay;
  duration: string;
  cost: number; // USD per person (0 if free or unconfirmed)
  officialTicket?: string;
  category: ActivityCategory;
  emoji: string;
  booked: boolean;
  notes?: string;
  mapsUrl?: string;
}

export interface BudgetBreakdown {
  flights: number;
  accommodation: number;
  food: number;
  activities: number;
  shoppingBuffer: number;
}

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'INR';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  rateFromUSD: number;
  label: string;
}

export interface TripSuggestion {
  id: string;
  promptTitle: string;
  badge: string;
  destinationId: string;
  days: number;
  travelers: number;
  targetBudget: number;
  vibeSummary: string;
  whyItFits: string;
  hiddenGems: string[];
  sampleBudget: BudgetBreakdown;
}

export interface GlobalCityHit {
  id: number;
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  population?: number;
  country_code?: string;
}

export interface MateyCitation {
  title: string;
  url: string;
}

export type MateyAction =
  | { type: 'plan_city'; city: string }
  | {
      type: 'add_itinerary';
      day: number;
      title: string;
      timeOfDay: TimeOfDay;
      costUSD: number;
      category?: ActivityCategory;
      emoji?: string;
      notes?: string;
    }
  | { type: 'set_days'; days: number }
  | { type: 'set_budget'; budgetNative: number }
  | { type: 'toggle_flight'; includeFlight: boolean };

export interface MateyMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  citations?: MateyCitation[];
  actions?: MateyAction[];
  modelUsed?: string;
  webGrounded?: boolean;
  cached?: boolean;
}

export type AppTheme = 'light' | 'dark' | 'ocean' | 'sunset';

export interface MateyTripContext {
  destination: Destination;
  tripDays: number;
  travelers: number;
  targetBudgetPerPerson: number;
  totalEstimatedCostPerPerson: number;
  budget: BudgetBreakdown;
  includeFlight: boolean;
  currency: CurrencyConfig;
  itinerary: ItineraryItem[];
}
