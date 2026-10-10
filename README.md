# Trip Planner (Customizable Tourism Trip Planner)

A mobile application built with Expo and React Native for personalized tourism trip planning. Tourists select attractions, customize their days, and receive live computations of travel costs, travel times, distances, schedule windows, and remaining budget.

The core philosophy: **The tourist stays in control; the system only calculates, suggests, and visualizes.**

---

## 🏛️ Architecture Pipeline

The data and state in Trip Planner flow unidirectionally through a clean, decoupled pipeline:

```mermaid
flowchart TD
    A[Places JSON<br/><i>data/places.json</i>] --> C[Scoring Engine<br/><i>lib/scoring.ts</i>]
    B[User Preferences<br/><i>City, Budget, Days, Interests, Mode</i>] --> C
    C --> D[Discover Screen<br/><i>Recommendations & Exploration</i>]
    D -->|User Selects Places| E[Itinerary Store<br/><i>Zustand + AsyncStorage</i>]
    E --> F[Trip Calculator<br/><i>lib/tripCalc.ts</i>]
    F --> G[Trip Summary & Warnings<br/><i>Cost, Time, Distance, Budget, Alerts</i>]
    G --> H[Interactive UI<br/><i>Draggable FlatList, Timeline, Live Stats</i>]
    H -.->|User Reorders / Edits| E
```

### Pipeline Stages

1. **Places JSON (`data/places.json`)**:
   Static, verified database of tourist destinations (e.g. 18 curated attractions across Mysuru and surrounding regions) containing coordinates, category, entry fees, average visit durations, operating hours, and popularity metrics.
2. **User Preferences (`types/index.ts -> Preferences`)**:
   Tourist configuration including budget, duration (days), selected interest categories, transport mode (`walk`, `bike`, `auto`, `cab`), operating hours window (`dayStart`, `dayEnd`), and expected food allowance per day.
3. **Scoring Engine (`lib/scoring.ts`)**:
   A deterministic scoring algorithm that ranks candidate places based on alignment with user interests, popularity, rating, and geographic feasibility.
4. **Discover (`app/discover.tsx` / Place Browser)**:
   Visual catalog presenting recommended destinations with filtering by category, search, and details. Users add selected attractions to specific days of their itinerary.
5. **Itinerary Store (`store/tripStore.ts`)**:
   Client-side Zustand store with AsyncStorage persistence (`zustand/middleware/persist`). Tracks trips, preferences, and ordered stops (`Stop[]`). **Strict guarantee**: The store never mutates or reorders stops without explicit user actions.
6. **Trip Calculator (`lib/tripCalc.ts`)**:
   Pure, deterministic calculation engine in `lib/`. Given preferences and stops, it computes:
   - Haversine + road factor distances between consecutive stops
   - Mode-dependent travel times and travel costs (bike/auto/cab/walk)
   - Total entry ticket fees
   - Total food allowance across travel days
   - Sequential arrival/departure timeline windows
   - Live safety warnings (`OVER_BUDGET`, `DAY_TIME_EXCEEDED`, `ARRIVES_AFTER_CLOSING`, `BEFORE_OPENING`)
7. **UI (`app/`, `components/`)**:
   Rich, responsive mobile interface powered by `react-native-draggable-flatlist` for drag-and-drop itinerary reordering, real-time summary indicators, schedule cards, and proactive warning badges.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| Framework | **Expo SDK 57** (React Native 0.86, React 19) |
| Routing | **Expo Router** (typed file-based routes) |
| Language | **TypeScript Strict** (`noImplicitAny`, no `any`) |
| State Management | **Zustand** with `persist` middleware (`@react-native-async-storage/async-storage`) |
| Lists & Drag-and-Drop | **react-native-draggable-flatlist** + `react-native-gesture-handler` + `react-native-reanimated` |
| Testing | **Jest** via `jest-expo` |
| Backend & Cloud | **None** (Offline-first, 0 paid APIs, 0 API keys) |

---

## 📂 Project Structure

```
mini_project/
├── app/                  # Expo Router screens
│   ├── _layout.tsx       # Root layout & providers
│   └── index.tsx         # Trip Planner home dashboard
├── components/           # Modular, functional UI components
├── constants/            # Configuration constants
│   └── config.ts         # Travel speeds, km costs, road factor, food budget
├── data/                 # Datasets
│   ├── places.json       # 18 Mysuru tourist attractions
│   └── README.md         # Verification guidelines for pricing & timings
├── lib/                  # Pure calculation functions
│   ├── calc.ts           # Core calculation logic
│   └── __tests__/        # Jest unit tests for calculations
│       └── calc.test.ts  # Test suite verifying calculations
├── store/                # Zustand stores
│   └── tripStore.ts      # Persistent trip & itinerary state
├── types/                # Strict TypeScript interfaces
│   └── index.ts          # Place, Preferences, Trip, Summary, Warning definitions
├── AGENTS.md             # AI pairing guidelines and coding rules
├── jest.config.js        # Jest configuration (jest-expo preset)
├── tsconfig.json         # Strict TypeScript configuration
└── package.json          # Project dependencies & scripts
```

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Development Server
```bash
npx expo start
```
- Press `a` for Android Emulator
- Press `w` for Web Browser
- Scan the QR code using Expo Go on your mobile device

### 3. Verification & Testing
```bash
# Typecheck
npx tsc --noEmit

# Run unit tests
npm test

# Lint code
npx expo lint
```

---

## ✅ Definition of Done
Every feature and modification must satisfy:
1. `npx tsc --noEmit` exits with 0 errors.
2. `npm test` runs and passes all calculation tests.
3. App compiles and launches cleanly without bundling warnings.
4. No direct calculations in components or stores; all math stays in `lib/`.
5. The tourist's planned stops are never automatically modified.
