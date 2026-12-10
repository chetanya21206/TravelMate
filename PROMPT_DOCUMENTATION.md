# 🧠 TravelMate — Prompt Engineering Documentation

> **Competition Artifact:** End-to-end prompt architecture, iterative refinement methodology, and runtime RAG/action-schema prompt design for **TravelMate**.  
> **Repository:** https://github.com/chetanya21206/TravelMate

---

## 1. Prompt Engineering Philosophy

Building a commercial-grade travel planner through AI requires two distinct levels of prompt discipline:

1. **Build-Time Specification Prompting:** Converting broad product ideas into testable architectural invariants, zero-hallucination data contracts, responsive breakpoint specs, and regression verification loops.
2. **Runtime System Prompt Engineering (`Matey AI`):** Designing a token-efficient, retrieval-grounded, multilingual system prompt inside the live app ([src/services/mateyAiService.ts](src/services/mateyAiService.ts)) that emits both human-readable guidance and strictly validated UI-sync JSON actions (`<matey_actions>`).

Instead of vague one-shot requests, every capability in **TravelMate** follows the **R-T-C-F-O-G** framework (**Role · Task · Context · Format · Output · Guardrails**).

---

## 2. Master Product Specification Prompt (Refactored Engineer Blueprint)

Below is the structured master prompt distilled from the competition requirements using crisp engineering constraints and falsifiable acceptance criteria:

```text
ROLE
You are a Senior Full-Stack Product Engineer and UX Architect specializing in interactive consumer web applications (React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion).

TASK
Design and build "TravelMate", a responsive, budget-first worldwide trip, expense, and itinerary planner featuring real destination data, multi-currency budgeting, smart activity scheduling, printable boarding passes, and an embedded live-internet AI co-pilot ("Matey AI").

CONTEXT & FUNCTIONAL REQUIREMENTS
1. Onboarding-First Flow:
   - Start on a Budget Onboarding screen asking: Currency (USD, EUR, GBP, JPY, INR), Per-Person Budget, Trip Length (2–14 days), Travelers (1–8), Travel Vibe, and whether to Include or Ignore Round-Trip Flight Costs.
   - Never persist temporary user city searches across page reloads.

2. Worldwide Live Data & Zero-Placeholder Policy:
   - Curate flagship destinations AND support live search for ANY city worldwide via Open-Meteo Geocoding + Wikivoyage/Wikipedia APIs + Open-Meteo live weather.
   - Compute per-city Real-World Expense Baselines (Flight RT, Stay/Night, Meals/Day, Transit/Day) and match monument tickets cleanly; use "FREE" or "Gate Info" when official prices are unavailable rather than inventing synthetic costs.
   - Store budget values in unrounded float USD internally and convert dynamically using live exchange rates (Frankfurter API), rounding only on display via locale-aware formatters (`en-IN` for INR, `en-US` otherwise).

3. Cross-Component Math Invariant:
   - Every view (Navbar pill, Destination Cards, City Modal, Budget Tab, Boarding Pass) MUST compute:
     Total = (includeFlight ? EffectiveFlight : 0) + (Stay + Meals + Transit) * Days + KnownTicketCosts.

4. Smart Schedule Capacity Manager:
   - When adding activities from Major Activities & Real Ticket Data, prevent duplicate stops, automatically distribute activities across Day 1..N using ideal Morning/Afternoon/Evening slots, and trigger an Over-Capacity Warning with "+1 Day" & "Smart Divide" controls whenever stops exceed 3/day or ~9 hrs/day.

5. Responsive UI, Themes, Alert State & Print Isolation:
   - Provide Light, Dark, Ocean, and Sunset themes in Settings, plus an automatic Over-Budget reddish visual alert state when planned costs exceed the user's goal.
   - Ensure zero horizontal overflow across mobile (375px), laptop (1080px), and desktop (1280px+), with a single non-duplicative sticky Navbar.
   - Render a two-panel Boarding Pass with deterministic SVG barcode and isolated `@media print` styling.

6. Embedded "Matey AI" Assistant:
   - Integrate OpenRouter free-tier models with live web grounding, automatic any-language detection/reply matching, session caching/rate-limit protection, and one-click UI sync actions.

VERIFICATION GATE
- Must pass `tsc -b && vite build` and `oxlint` with 0 errors.
- Verify live in headless/webview browser at 1280x800, 1080x800, and 375x812 with zero console errors.
```

---

## 3. Iterative Prompt Refinement Log (Diagnose → Constrain → Verify)

Great prompt engineering happens through tight feedback loops: identifying where naive prompts introduce ambiguity, silent fallbacks, or math drift, and tightening the prompt with explicit invariants.

| Iteration | Initial Prompt Challenge | Diagnosed Failure / Gap | Refined Engineering Prompt Constraint | Verified Implementation Result |
| :--- | :--- | :--- | :--- | :--- |
| **01 · Visual Accessibility** | Playful animated travel hackathon site | Nested UI chrome and cartoon-worded labels cluttered navigation and used synthetic images | *Remove the word "cartoon" from visible UI labels; preserve playful neo-brutalist theme styling; use verified online destination photography with fallbacks.* | Clean, accessible tabs + `DestinationPhoto.tsx` with `no-referrer` & Openverse/Wikimedia fallback |
| **02 · Global Coverage & Truthfulness** | Support all locations with real expenses & tickets | Static destination array couldn't handle searched towns; missing prices risked fake `$20` defaults | *Integrate Open-Meteo Geocoding + Wikivoyage/Wikipedia live parsing; never fabricate ticket amounts (`null` → `Gate Info`); compute per-country/city-tier expense baselines.* | Any worldwide city (`Prague`, `Manali`, `Panipat`) loads real coordinates, weather, sights, & baselines (`countryBaselines.ts`) |
| **03 · Flow Inversion & Precision** | Ask budget first; clean INR conversion | Defaulting to `Kyoto` before asking budget; integer rounding drifted INR amounts (`30000` → `30026`) | *Gate studio behind `BudgetOnboarding` first; keep searched cities session-only; store exact float USD values (`finalNative / rateFromUSD`) and round only at render time.* | Exact INR values (`₹10,000`, `₹20,000`, `₹25,000`) & `en-IN` grouping across reloads |
| **04 · Single Cost Invariant** | 2-day Panipat showed `₹4,448/d` but `Est. ₹20,018` | Hidden `$60 + $60` activity/buffer padding in `App.tsx` conflicted with card math | *Eliminate synthetic cost buffers; extract shared `getDestinationDailyCost` & `estimateDestinationTripTotal` helpers used identically by Cards, Navbar, Budget, and Suggestions; add Welcome + Studio flight toggle.* | `2 × ₹4,447 = ₹8,894` (`No Flight`) / `₹17,695` (`Flight Included`) matches 1:1 across all views |
| **05 · Layout & Print Engineering** | Fix repetitive header boxes, laptop/mobile overflow & print ticket | Stacked Navbar+Hero duplicated controls; `lg` inline nav overflowed at `1080px`; `window.print()` printed dark overlay & clipped itineraries | *Consolidate into one Navbar (`xl` single row, `4-col` grid on mobile/tablet); add `@media print` body isolation (`.print-ticket-portal`) + SVG barcode + tear-off stub.* | Zero overflow at `375px`, `1080px`, `1280px`; clean isolated two-panel printable Boarding Pass |
| **06 · Capacity & Alert Sync** | Multi-activity division, warnings & UI themes | Adding multiple sights dumped all items onto Day 1 without warnings; dark mode & over-budget feedback needed clear separation | *Enforce comfortable capacity (`3 stops` / `9h` per day) via `itineraryScheduler.ts`; emit `data-overbudget="true"` reddish wash over any selected theme.* | Duplicate-free smart slot assignment, `Packed Schedule Warning` + `+1 Day`, and 4 Settings themes |
| **07 · Dynamic Prompt Parsing** | Natural-language prompts for non-curated cities & INR | Static 21-city `keywordMap` fell back to Kyoto on `"Prague"`; bare numbers parsed as USD | *Extract destination phrases dynamically via live geocoding when unmatched; parse explicit symbols (`$`, `₹`, `€`, `£`, `¥`, `k`) or fall back to active Navbar currency.* | `"4 days in Prague under $900"` & `"3 days in Manali under 25000"` match accurately |

---

## 4. Runtime Prompt Engineering Architecture (`Matey AI`)

**Matey AI** ([src/services/mateyAiService.ts](src/services/mateyAiService.ts)) demonstrates production-grade runtime prompt design under strict latency, rate-limit, and accuracy constraints.

### A. Pre-Inference Real-Time Grounding Pipeline
Rather than relying on frozen model weights (or failing if paid web-search plugins hit credit limits), `fetchLiveInternetContext()` runs **3 parallel, CORS-safe live requests** (with a `3.2s` `AbortController` timeout) before constructing the system prompt:
1. **Open-Meteo Live Weather & Local Clock** (`temperature_2m`, wind, 3-day rain/temp forecast, real destination timezone clock).
2. **Wikipedia Live Search (`origin=*`)** scoped to the destination + user query topic.
3. **Wikivoyage Travel Guide Search (`origin=*`)** for neighborhood, dining, and transit snippets.

### B. Actual System Prompt Anatomy (`buildSystemPrompt`)
Every turn dynamically assembles 4 orthogonal prompt blocks:

1. **`LANGUAGE RULE` (Multilingual Zero-Friction Switching):**
   - In `Auto` mode: instructs the model to match the **exact language and script** of the user's latest message (English, Hindi Devanagari, Hinglish, Spanish, French, Japanese, Arabic, German) without requiring UI switches.
2. **`ACTIVE TRAVELMATE TRIP STATE` (Live UI Grounding):**
   - Injects exact live city, duration, travelers, exchange rate (`1 USD = X CUR`), goal vs. current estimated total (`WITHIN BUDGET` / `OVER BUDGET`), per-day cost breakdown (`Stay / Meals / Transit`), `Round-Trip Flight` status, loaded sights, and existing day-by-day itinerary.
3. **`LIVE INTERNET GROUNDING FETCHED JUST NOW`:**
   - Supplies timestamped weather, local clock, and Wikipedia/Wikivoyage snippets alongside OpenRouter `:online` web citations when enabled.
4. **`RESPONSE GUIDELINES` + Structured Sync Schema (`<matey_actions>`):**
   - Enforces concise `100–240` word scannable replies, anti-fabrication of unverified prices, local currency conversion, and an optional strict trailing action block:
   ```xml
   <matey_actions>
   [
     {"type":"plan_city","city":"Jaipur"},
     {"type":"add_itinerary","day":1,"title":"Amber Fort","timeOfDay":"Morning","costUSD":12,"category":"Culture","emoji":"🏰"},
     {"type":"set_days","days":3},
     {"type":"set_budget","budgetNative":15000},
     {"type":"toggle_flight","includeFlight":false}
   ]
   </matey_actions>
   ```

### C. Output Parsing, Model Routing & Rate-Limit Defense
Because **TravelMate** runs on OpenRouter's free tier (`50 requests/day` limit), our prompt engineering includes runtime reliability safeguards:
- **Sanitized Tag Extraction (`parseMateyResponse` + `sanitizeActions`):** Safely strips `<matey_actions>...</matey_actions>` (including truncated partial tags) from visible Markdown, validates enums (`Morning | Afternoon | Evening`, `ActivityCategory`), clamps numeric ranges (`days: 2..14`, `costUSD: 0..5000`), and caps arrays to `6` actions so malformed LLM output can never crash React state.
- **Model-Specific Reasoning Config:** Empirically tested models revealed `meta/muse-ember-1.1:free` benefits from `reasoning: { exclude: true, effort: "minimal" }` to keep responses snappy (~`2.2s`), whereas `nvidia/nemotron-*` free reasoning models return `content: null` if `reasoning.exclude` is set—so `ONLINE_MODELS` and `FREE_FAST_MODELS` tailor request parameters per model.
- **Zero-Waste Cache & Resilience:**
  - `15-minute sessionStorage` cache keyed by `(prompt, destination, days, budget, currency, includeFlight, language, webMode)`.
  - `1.2s` duplicate-send debounce lock + fallback cascade (`meta/muse-ember-1.1:free:online` → `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` → `meta/muse-ember-1.1:free` → `nvidia/nemotron-3.5-lightning:free` → `openrouter/free`).

---

## 5. Evaluation & Quality Matrix

| Dimension | Target Criteria | Verified Status |
| --- | --- | --- |
| **Multilingual Fluency** | Prompting in English, Hinglish, or Hindi returns natural script-matched answers with synced local currency figures | Verified live (Hindi/Hinglish & English turns on Jaipur) |
| **Action Sync Fidelity** | `<matey_actions>` tags stripped from chat UI; clicking action chips updates Itinerary/City/Days cleanly | Verified (`Add "Amber Fort"` synced to Day 1 Itinerary) |
| **Grounding & Citations** | Weather & destination info reflect live external APIs with clickable source links | Verified (`🌐 Live Info` + source links) |
| **Cost Math Parity** | Onboarding → Card → Navbar → Budget → Boarding Pass totals agree cleanly with Flight ON & OFF | Verified across INR (`₹8,894` / `₹17,695`) & USD |
| **Multi-Viewport Layout** | Zero horizontal overflow & no clipped controls on Mobile (`375×812`), Laptop (`1080×800`), Desktop (`1280×800`) | Verified with 0 console errors |
| **Build Integrity** | Clean TypeScript compile (`tsc -b`), Vite bundle, and linter (`oxlint`) pass | Verified (`0` errors) |
