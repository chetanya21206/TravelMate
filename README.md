# ✈️ TravelMate — Budget-First Worldwide Trip, Budget & Itinerary Planner

**TravelMate** is a playful, responsive travel planning studio built for travelers who want real numbers instead of guesswork. Start with your actual budget and currency, choose whether to include round-trip flights or travel by road/train, search **any city on Earth**, inspect real monument ticket rates and daily living baselines, divide activities smartly across your days, chat with a live-web multilingual AI co-pilot (**Matey AI**), and print a two-panel Boarding Pass.

> **Repository:** https://github.com/chetanya21206/TravelMate  
> **Prompt Engineering Doc:** [PROMPT_DOCUMENTATION.md](PROMPT_DOCUMENTATION.md)  
> **Live App:** Local dev preview at `http://localhost:5173/` (ready for static hosting via `npm run build` on Vercel / Netlify / GitHub Pages)

---

## 🎯 Problem

Most travel planners fail travelers in three common ways:
1. **Destination-first, budget-last:** You pick a dream city and build an itinerary before realizing daily stays, meals, transit, and airfare blow past your actual budget.
2. **Static city lists & fake pricing:** Hardcoded 10–20 city demos break the moment a traveler searches a real hometown, regional getaway, or lesser-known city, or switches out of USD.
3. **Overpacked itineraries & broken printouts:** Adding 8 sightseeing stops to a 2-day trip piles everything onto Day 1 without warning, and clicking print dumps the whole cluttered webpage.

**TravelMate fixes all three** with a budget-first onboarding flow, live worldwide travel APIs grounded by country & city baselines, a smart capacity-aware day scheduler, and an isolated printable Boarding Pass.

---

## ✨ Key Features

- **💰 Budget-First Welcome Onboarding (`USD`, `EUR`, `GBP`, `JPY`, `INR`)**
  - Pick your native currency, per-person budget, trip length (`2–14` days), traveler count, preferred vibe, and whether to **Include Flight Price** or **Ignore Flight Price** (for road/train/separate bookings).
  - Real-time FX conversion uses live rates with exact float storage so INR/EUR/GBP/JPY figures stay accurate without rounding drift.
- **🌍 Explore Curated + Any City Worldwide (Session-Only Global Search)**
  - Browse 21 curated worldwide destinations or search **any city globally** (Open-Meteo Geocoding + live Wikivoyage & Wikipedia sights + live local weather). Searched cities stay cleanly session-only and never clutter reloads.
  - Interactive city map (`Esri World Street Map` tiles + direct Google Maps links) inside every destination modal.
- **🧠 Smart Worldwide Prompt Suggester (`Suggestions` Tab)**
  - Parse natural-language prompts with any city worldwide (e.g., `"4 days in Prague under $900"` or `"3 days in Manali under ₹25,000"`).
  - Automatically understands explicit currency symbols (`$`, `₹`, `€`, `£`, `¥`, `k` shorthand) **or** falls back to the user's active navbar currency, and queries live global travel APIs when a prompt names a city outside the curated list.
- **🗓️ Smart Activity Scheduler & Over-Capacity Warnings**
  - Adding activities from **Major Activities & Real Ticket Data** prevents duplicate clutter, picks the least-loaded day and natural time slot (`Morning` / `Afternoon` / `Evening`), and stays synced with the **Itinerary** builder.
  - Displays a live **Packed Schedule Warning** with a one-click **`+1 Day`** & **`Smart Divide`** rebalance action when selected stops/hours exceed comfortable completion (`3` stops / `~9 hrs` per day).
- **🤖 Matey AI — Free, Fast, Multilingual & Live-Web Synced**
  - Powered by OpenRouter free-tier models with automatic fallback (`meta/muse-ember-1.1:free:online`, `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`, `meta/muse-ember-1.1:free`, `nvidia/nemotron-3.5-lightning:free`, `openrouter/free`), 15-minute session caching, and pre-fetched Open-Meteo + Wikipedia + Wikivoyage live context.
  - Answers in any language (matching your prompt script or manual language selector) and provides one-click **Sync Action** buttons (`Plan City`, `Add to Day N`, `Set Days`, `Toggle Flight`).
- **🎨 4 Display Themes & Over-Budget Reddish Alert Mode**
  - Switch between **Sunny Light**, **Midnight Dark**, **Ocean Breeze**, and **Sunset Coral** inside **Settings (`⚙️`)**.
  - Whenever planned costs exceed your budget goal, the UI shifts smoothly to a clear reddish warning palette until costs fit back within budget.
- **🎫 Authentic Printable Boarding Pass**
  - Two-panel Boarding Pass (`Main Pass` + tear-off `Boarding Stub`), deterministic PNR, itemized fare breakdown, 42-bar SVG barcode, copyable summary, and clean `@media print` isolation.

---

## 📸 Screenshots

| Worldwide Destinations Studio (Desktop) | Smart Divide & Over-Budget Red Alert | Two-Panel Boarding Pass & Mobile Ready |
| :---: | :---: | :---: |
| ![TravelMate Destinations Studio](docs/screenshots/destinations-studio.png) | ![Smart Divide & Over-Budget Mode](docs/screenshots/smart-itinerary-overbudget.png) | ![Printable Boarding Pass](docs/screenshots/boarding-pass.png) |

---

## 🌐 Real-Time APIs & Data Sources Used

| Service | Purpose in TravelMate | Auth Required |
| --- | --- | --- |
| **Open-Meteo Geocoding & Forecast** (`geocoding-api.open-meteo.com`, `api.open-meteo.com`) | Worldwide city search, coordinates, live temperature, wind & 3-day outlook | No (Free) |
| **Wikivoyage & Wikipedia APIs** (`en.wikivoyage.org/w/api.php`, `en.wikipedia.org/w/api.php`, `rest_v1`) | Real local attractions, eat/sleep price extraction, gate ticket details & summaries | No (Free) |
| **Openverse & Wikimedia Commons** | Verified real destination photography with automatic fallbacks | No (Free) |
| **Esri World Street Map Tiles & Google Maps Links** | Interactive slippy map (`InteractiveCityMap.tsx`) + official place directions | No (Free) |
| **Frankfurter Exchange Rates** (`api.frankfurter.app`) | Live `USD → EUR / GBP / JPY / INR` FX conversion | No (Free) |
| **OpenRouter API** (`openrouter.ai/api/v1/chat/completions`) | Free-tier multilingual **Matey AI** chat with web citations & fallback routing | Optional `VITE_OPENROUTER_API_KEY` |

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8
- **Styling & Animation:** Tailwind CSS v4, Framer Motion, Lucide React, Canvas Confetti
- **Tooling:** `tsc -b`, `vite build`, Oxlint

---

## 🚀 Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/chetanya21206/TravelMate.git
   cd TravelMate
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Matey AI (Local & Vercel)**  
   - **Local dev:** Copy `.env.example` to `.env.local` and add a free [OpenRouter](https://openrouter.ai/) API key:
     ```bash
     cp .env.example .env.local
     ```
     ```env
     VITE_OPENROUTER_API_KEY=your_openrouter_key_here
     ```
     *(`.env.local` is gitignored via `*.local` in `.gitignore`.)*
   - **Vercel deployment:** Never commit API keys to GitHub. Instead, add **`OPENROUTER_API_KEY`** in **Vercel → Project Settings → Environment Variables** and redeploy. Requests automatically route through the included serverless proxy ([`api/matey.js`](api/matey.js)) without exposing your key in client JavaScript!

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173/` in your browser.

5. **Production build & lint**
   ```bash
   npm run build
   npm run lint
   ```
