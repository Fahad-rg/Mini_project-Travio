# 🌍 Travio (Customizable Tourism & Itinerary Planner)

> **"Your places. Your budget. Your plan."**

A production-grade mobile application built with **Expo**, **React Native**, and **TypeScript**, designed for personalized, cost-effective tourism trip planning. Tourists choose destinations, customize their schedule across multiple days, and receive instant, real-time recalculations of travel costs, travel times, distances, scheduled time windows, and remaining budget.

> **Core Philosophy & Architectural Contract:**  
> **The user stays in control.** The system never silently mutates or reorders a tourist's itinerary. It strictly calculates, visualizes, warns, and suggests. Any modification requires an explicit user action (e.g., tapping "Apply").

---

## 📸 Screenshots Showcase (Placeholders)

| Discover & Explore | Itinerary & Suggestions | Interactive Map (OSRM) |
|:---:|:---:|:---:|
| ![Discover Screen Placeholder](assets/images/icon.png) | ![Itinerary Screen Placeholder](assets/images/icon.png) | ![Interactive Map Placeholder](assets/images/icon.png) |

| Analytics Dashboard | Saved Trips Management | Route Optimization |
|:---:|:---:|:---:|
| ![Analytics Placeholder](assets/images/icon.png) | ![Saved Trips Placeholder](assets/images/icon.png) | ![Route Optimizer Placeholder](assets/images/icon.png) |

---

## ✨ Features

### 1. 🔍 Multi-Factor Attraction Discovery & Ranking
- Curated database of verified tourist places with coordinates, entry fees, operational hours, categories, ratings, and popularity.
- Multi-factor scoring engine (`lib/scoring.ts`):
  $$\text{Score} = 0.50 \times \text{InterestMatch} + 0.20 \times \frac{\text{Popularity}}{5} + 0.15 \times \frac{\text{Rating}}{5} + 0.15 \times \text{Affordability}$$
- Search by keyword and filter by category (`Historical`, `Nature`, `Religious`, `Food`, `Shopping`, `Adventure`, `Museum`).
- Sort dynamically by **Best Match**, **Cheapest**, **Nearest**, and **Top Rated**.

### 2. ⚡ Live Trip Calculation Engine
- **Travel Distance**: Haversine geodesic distance with an empirical road factor ($1.30\times$) for Indian urban roads (`lib/distance.ts`).
- **Transit Cost & Time**: Mode-dependent transit computations (`walk`, `bike`, `auto`, `cab`) between consecutive stops within each day.
- **Cost Aggregation**: Entry fees + Transit costs + Daily food allowances.
- **Clock Timetable**: Computes sequential arrival and departure clock times starting from user-configured `dayStart` to `dayEnd`.
- **Proactive Safety Warnings**: Instant notifications for `OVER_BUDGET`, `DAY_TIME_EXCEEDED`, `ARRIVES_AFTER_CLOSING`, and `BEFORE_OPENING`.
- **Indian Rupee (₹) Format**: Standardized `formatINR()` utility with Indian digit grouping (e.g. ₹1,25,000).

### 3. 🤖 AI-Powered Indian Destination Resolution (Supabase + Google Gemini)
- Search any destination in India (e.g., Manali, Jaipur, Goa, Hampi, Kochi, Varanasi).
- Edge function (`resolve-destination`) uses Nominatim geocoding and Google Gemini with Google Search Grounding to research attractions with verified operational hours, ticket prices, and seasonal notes.
- Multi-state disambiguation bottom sheet when a destination name spans multiple states (e.g., Aurangabad in Maharashtra vs. Bihar).
- Instant multi-user cache in PostgreSQL: researched once, instant for all subsequent travelers.

### 4. ✍️ AI Itinerary from a Single Sentence (`plan-from-text`)
- Describe your dream trip in one sentence (e.g., *"2 days in Mysuru, heritage and palaces, budget under 2000"*).
- Gemini schedules attractions across available days based on user preferences.
- **Strict User Agency**: Generates an interactive preview card; stats (cost, time, distance, budget) are **strictly calculated via `calculateTrip`**—never relying on LLM hallucinated numbers.
- User can review and choose to either **Replace current itinerary** or **Add to current itinerary**.

### 5. 📅 Interactive Drag-and-Drop Itinerary
- Per-day tabs supporting up to 7-day vacations.
- Smooth drag-and-drop reordering powered by `react-native-draggable-flatlist`.
- Inline editing of visit duration, stop deletion, and multi-day stop migration.
- Real-time transit leg indicators (distance in km and transit time in minutes to next stop).

### 6. 🧠 Rule-Based Assist Suggestions (`lib/suggestions.ts`)
- **Over Budget**: Recommends removing the stop with the lowest score-per-rupee to immediately save funds.
- **Free Time & Budget Surplus**: Identifies remaining time before day end and suggests the highest-rated unvisited place fitting the remaining budget.
- **Closing Time Warnings**: Detects when scheduled arrival occurs after closing time and offers a 1-tap reorder swap.
- **Rain Weather Advisory**: Warns when precipitation probability exceeds 60% and suggests switching to indoor attractions (palaces, museums).
- **User Agency Guaranteed**: Suggestions are displayed as actionable cards with an `Apply` button. Nothing in the itinerary changes unless the user explicitly taps Apply.

### 7. ⛅ Live Weather Integration (Open-Meteo)
- Zero paid APIs and zero API keys required.
- Fetches real-time multi-day weather forecasts using the free Open-Meteo API.
- In-memory caching and silent failover for network resilience.
- Weather chip rendered per day showing temperature range, weather condition, and rain probability.

### 8. 🗺️ Interactive Map & Real-Road Routing
- Embedded Leaflet map rendered inside `react-native-webview` with OpenStreetMap tiles (100% free, no API keys).
- Real road polylines queried from the public Open Source Routing Machine (OSRM) API.
- Graceful straight-line fallback with "Approximate route" indicator if OSRM is unreachable or times out (>5s).
- Day selector chips, color-coded markers, and sticky bottom summary card.

### 9. 📊 Comprehensive Analytics Dashboard (`app/analytics.tsx`)
- Powered by `react-native-gifted-charts`:
  - **Category Breakdown**: Bar chart of places per category.
  - **Cost Breakdown**: Donut chart detailing Entry Tickets vs. Transit Costs vs. Food Allowances.
  - **Duration Breakdown**: Horizontal bar chart of visit duration per attraction.
  - **Budget vs. Popularity**: Scatter/bubble analysis comparing entry fees to visitor popularity.
- **4 Instant Insight Cards**: Most popular free place, cheapest category, best rating-per-rupee attraction, and average visit duration.

### 10. 💾 Saved Trips Management (`app/saved.tsx`)
- Full persistence using Zustand with `@react-native-async-storage/async-storage`.
- Snapshot city and places data with each saved trip for reliable offline replay.
- Load saved itineraries into the active planner.
- Duplicate trips, rename trips with validation, and delete with interactive confirmation modals.

### 11. 🎨 Modern Polish & Accessibility
- **Design Tokens**: Centralized in `constants/theme.ts` featuring primary Teal (`#0F766E`), 16px radius cards, and typography scales.
- **Dark Mode**: Seamless light and dark mode tokens via `useThemeColors()`.
- **Skeleton Loaders**: Smooth pulsing skeleton placeholders (`components/SkeletonLoader.tsx`).
- **Error Boundary**: React Error Boundary (`components/ErrorBoundary.tsx`) catching runtime crashes with one-tap reset.
- **Pull-to-Refresh**: Native `RefreshControl` across Discover, Itinerary, and Saved Trips.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph Data & Persistence
        A[Curated Places JSON<br/>data/places.json]
        B[Open-Meteo Weather API<br/>lib/weather.ts]
        C[OSRM Routing API<br/>lib/routing.ts]
        D[AsyncStorage Store<br/>store/tripStore.ts]
    end

    subgraph Pure Calculation Engine [lib/]
        E[Scoring & Ranking<br/>lib/scoring.ts]
        F[Geodesics & Travel Time<br/>lib/distance.ts]
        G[Trip Cost & Timetable<br/>lib/tripCalc.ts]
        H[Route Optimizer<br/>lib/optimize.ts]
        I[Analytics Metrics<br/>lib/analytics.ts]
        J[Rule-Based Suggestions<br/>lib/suggestions.ts]
    end

    subgraph State & Presentation
        K[Zustand Persistent Store]
        L[Discover Screen]
        M[Itinerary Screen + Drag & Drop]
        N[Interactive Map Screen]
        O[Summary & Cost Screen]
        P[Analytics Screen]
        Q[Saved Trips Screen]
    end

    A --> E
    B --> J
    C --> N
    D <--> K

    K --> G
    E --> L
    F --> G
    G --> M
    G --> O
    G --> I
    G --> J
    H --> M
    I --> P
    J --> M
    K --> Q
```

### Architectural Principles
1. **Calculation Isolation**: All mathematical operations, heuristics, scoring routines, and routing evaluations are pure functions located in `lib/`. UI components never perform ad-hoc math.
2. **Strict User Agency**: Heuristics and suggestions never overwrite the user's plan. The user retains complete authority over every stop and day.
3. **Strict TypeScript**: `noImplicitAny: true`, strict null checks, and zero `any` types throughout the codebase.

---

## 📁 Folder Structure

```
travio/
├── app/                      # Expo Router screens and layouts
│   ├── (tabs)/               # Bottom tab navigation
│   │   ├── _layout.tsx       # Tab bar navigation configuration
│   │   ├── discover.tsx      # Attraction catalog with search & filters
│   │   ├── itinerary.tsx     # Drag-and-drop itinerary with suggestions & weather
│   │   ├── map.tsx           # Leaflet OSM map with OSRM routes
│   │   └── summary.tsx       # Financial summary, breakdown, export & save
│   ├── _layout.tsx           # Root navigation stack with ErrorBoundary
│   ├── index.tsx             # Entry redirect / onboarding screen
│   ├── preferences.tsx       # Trip preference configuration screen
│   ├── place-detail.tsx      # Attraction detail view modal
│   ├── saved.tsx             # Saved trips browser & manager
│   └── analytics.tsx         # Data analytics with Gifted Charts
├── components/               # Modular UI components
│   ├── ErrorBoundary.tsx     # React Error Boundary crash screen
│   ├── PlaceCard.tsx         # Attraction card with match badges
│   ├── SkeletonLoader.tsx    # Pulsing skeleton loading components
│   ├── StopItem.tsx          # Itinerary stop item with drag handles & timetable
│   ├── SuggestionsCard.tsx   # Actionable rule-based assist card
│   ├── SummaryBar.tsx        # Sticky bottom summary & budget status bar
│   ├── TripMap.tsx           # Leaflet WebView map with polyline routing
│   ├── WarningBanner.tsx     # Budget, opening hour, and day end warning banner
│   └── WeatherChip.tsx       # Weather condition badge with rain alerts
├── constants/                # Configuration and tokens
│   ├── config.ts             # Transit speeds, km costs, road factor, city centers
│   └── theme.ts              # Design tokens (Colors, Typography, Spacing, Radius)
├── data/                     # Static verified datasets
│   └── places.json           # 18 curated tourist destinations
├── lib/                      # Pure calculation functions (100% unit-tested)
│   ├── __tests__/            # Jest unit test suites
│   ├── analytics.ts          # Chart aggregation and insights calculations
│   ├── distance.ts           # Haversine geodesic and road travel formulas
│   ├── haptics.ts            # Haptic feedback integration
│   ├── hooks.ts              # Reactive trip summary hooks
│   ├── optimize.ts           # Nearest-neighbour route optimization heuristic
│   ├── routing.ts            # Public OSRM driving geometry client
│   ├── scoring.ts            # Multi-factor place scoring and sorting
│   ├── suggestions.ts        # Rule-based suggestions assist engine
│   ├── tripCalc.ts           # Full trip cost, timetable, and warning engine
│   └── weather.ts            # Open-Meteo weather client with silent failover
├── store/                    # Zustand state management
│   └── tripStore.ts          # Persistent trip state with AsyncStorage
├── types/                    # Domain models and strict interfaces
│   └── index.ts              # TypeScript contracts for places, trips, and state
├── AGENTS.md                 # Project rules, architecture constraints & checklist
├── app.json                  # Expo application configuration & plugins
└── package.json              # Dependencies and scripts
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm or yarn
- Expo Go app on iOS or Android (optional, for physical device testing)

### Installation
```bash
# Clone the repository and navigate to the project directory
cd travio

# Install dependencies
npm install
```

### Running Locally
```bash
# Start the Expo development server
npx expo start
```
- Press **`a`** to launch on an Android emulator.
- Press **`w`** to open in a web browser.
- Scan the printed QR code with the **Expo Go** app on your physical mobile device.

---

## 🧪 Testing & Verification

The project includes unit test coverage across all pure calculation engines in `lib/`:

```bash
# Run all Jest unit tests
npm test

# Verify strict TypeScript types (must exit with 0 errors)
npx tsc --noEmit
```

### Test Suites Included:
- `aiPlan.test.ts`: Verifies AI itinerary validation, keyword fallback, cooldown enforcement, and live calculation.
- `destinationUtils.test.ts`: Validates India-only geocoding, bounding box, state disambiguation, and place cleaning.
- `placesRepository.test.ts`: Tests remote and local places repository, city cache, and offline fallback.
- `tripCalc.test.ts`: Verifies cost breakdown, transit fees, timetable sequencing, and safety warnings.
- `suggestions.test.ts`: Tests all 4 suggestion rules (over-budget removal, under-budget addition, closing swap, rain warning).
- `weather.test.ts`: Validates WMO weather code mapping, caching, and silent error handling.
- `analytics.test.ts`: Tests chart data aggregation, budget categorization, and insight card metrics.
- `optimize.test.ts`: Validates nearest-neighbour route heuristic and distance savings calculations.
- `distance.test.ts`: Validates Haversine distance, road factor scaling, and transit durations.
- `scoring.test.ts`: Tests multi-factor attraction scoring and sorting algorithms.
- `routing.test.ts`: Tests OSRM route parsing and approximate line fallback.
- `tripStore.test.ts`: Tests Zustand store persistence, contiguous reindexing, stop movements, and trip duplication.

---

## 📋 Worked Example Walkthrough (Mysuru Mini Project Reference)

The application calculation engine was verified against the reference college mini project scenario:

| Parameter | Configuration |
|---|---|
| **Destination** | Mysuru, Karnataka |
| **Duration** | 1 Day (`10:00` to `18:00`) |
| **Budget** | ₹1,500 |
| **Travel Mode** | Auto (`₹15/km`, `25 km/h`) |
| **Interests** | Historical, Cultural |
| **Stops Planned** | 1. Mysore Palace, 2. Devaraja Market, 3. Jaganmohan Palace, 4. Chamundi Hill |

### Live Engine Calculation Results:
- **Total Distance**: `7.22 km`
- **Total Travel Time**: `19 mins`
- **Total Visit Duration**: `330 mins` (5.5 hrs)
- **Total Time**: `349 mins` (5.8 hrs)
- **Admission Costs**: `₹150` (Mysore Palace ₹100, Devaraja Market ₹0, Jaganmohan Palace ₹50, Chamundi Hill ₹0)
- **Transit Cost (Auto)**: `₹108`
- **Food Allowance**: `₹300`
- **Total Calculated Cost**: `₹558`
- **Remaining Budget**: `₹942` (out of ₹1,500)
- **Active Safety Warnings**: `0`

```
Schedule Sequence:
  Stop 1 (Mysore Palace):     Arrival 10:00 -> Departure 12:00
  Stop 2 (Devaraja Market):   Arrival 12:03 -> Departure 13:18
  Stop 3 (Jaganmohan Palace): Arrival 13:20 -> Departure 14:35
  Stop 4 (Chamundi Hill):     Arrival 14:49 -> Departure 15:49
```

---

## 🔮 Future Work & Roadmap

1. **Supabase Cloud Integration**:
   - Cloud database sync for itineraries across devices.
   - Real-time collaborative trip planning between travel companions.
2. **User Authentication & Profiles**:
   - Secure sign-in via OAuth (Google, Apple) and Magic Links.
   - User profile management for travel histories, favorite attractions, and custom travel styles.
3. **AI / LLM Trip Concierge**:
   - Natural language conversational trip adjustments ("Find me vegetarian restaurants near the palace").
   - Multimodal photo-based attraction discovery and automated personalized itinerary generation.
4. **Offline Vector Maps**:
   - Pre-cached offline vector map tiles for remote travel destinations without internet access.
