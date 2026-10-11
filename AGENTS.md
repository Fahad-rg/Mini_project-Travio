# AGENTS.md — Travio Project Guidelines

This file defines the project instructions, architectural boundaries, and coding standards for "Travio" ("Your places. Your budget. Your plan."). Read this document before starting any task.

---

## 1. Project Goal
**Travio** (Customizable Tourism & Itinerary Planner) is a college mini project mobile app.
- Tagline: *"Your places. Your budget. Your plan."*
- The tourist chooses places; the app calculates cost, time, distance, and remaining budget live.
- **The user stays in control**: The system only calculates, suggests, and visualizes.
- **Strict principle**: Never change the user's plan without an explicit user action.

---

## 2. Technology Stack (Do Not Substitute)
- **Framework**: Expo (latest stable SDK), React Native
- **Language**: TypeScript strict (`strict: true`, no `any`)
- **Navigation & Routing**: Expo Router (file-based routing in `app/`)
- **State Management**: Zustand with `persist` middleware backed by `@react-native-async-storage/async-storage`
- **Interactive UI**: `react-native-draggable-flatlist` (+ `react-native-gesture-handler`, `react-native-reanimated`)
- **Testing**: Jest via `jest-expo`
- **Backend & APIs**: No backend, no paid APIs, no API keys (all local calculations & static data)

---

## 3. Folder Structure
```
travio/
├── app/              # Expo Router screens and layouts (app/_layout.tsx, app/index.tsx, etc.)
├── components/       # Reusable, small, functional UI components
├── constants/        # Fixed configurations (travel speeds, costs per km, roadFactor, theme)
├── data/             # Tourism places JSON data and metadata documentation
├── lib/              # ALL calculation algorithms (pure functions: distance, time, cost, scoring, optimization)
│   └── __tests__/    # Jest unit tests for pure calculation logic
├── store/            # Zustand stores with AsyncStorage persistence
├── types/            # TypeScript domain models, interfaces, and shared types
├── assets/           # App icons, splash screens, and images
├── AGENTS.md         # This specification and coding guidelines
├── README.md         # Architecture and system documentation
└── package.json      # Dependencies and scripts
```

---

## 4. Architectural Rules & Coding Standards
1. **TypeScript Strict**:
   - `noImplicitAny: true`, strict null checks.
   - Absolutely no `any`. Use `unknown` or explicit generic types if dynamic data is encountered.
2. **Component Architecture**:
   - Functional components with React hooks exclusively.
   - Small, single-responsibility, modular components.
   - Separate presentational logic from calculation logic.
3. **Calculation Isolation**:
   - **ALL calculations MUST reside inside `lib/`**.
   - UI components and Zustand stores must only invoke pure calculation functions from `lib/`.
   - Never write inline math or ad-hoc calculation routines inside components, hooks, or stores.
4. **User Agency Principle**:
   - **Never change the user's plan without an explicit user action**.
   - The user selects and orders stops. The system provides real-time warnings, budgets, travel times, and suggestions, but does not overwrite or mutate user choices automatically.
5. **Expo / React Native Best Practices**:
   - Mobile-first patterns, responsive layouts, smooth performance.
   - Use `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
   - Do not edit generated native directories manually (use `app.json` config plugins).

---

## 5. Definition of Done Checklist
Before declaring any task done, verify:
- [x] TypeScript check passes: `npx tsc --noEmit` exits with 0 errors.
- [x] Test suite passes: `npm test` runs cleanly and all tests pass.
- [x] App boots cleanly: Expo compiles without bundling or runtime errors.
- [x] Code follows the rules: No `any`, calculations in `lib/`, user plan unmutated.
