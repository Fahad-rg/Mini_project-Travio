# Travio Design System & Stitch Specification (`design.md`)

> **Tagline:** *"Your places. Your budget. Your plan."*  
> **Visual Direction:** Calm Editorial Travel Studio — warm-minimalist, airy, photo-forward, and effortless for tourists planning Indian itineraries on mobile and web.

This document is the source of truth for designing and iterating on **Travio** in **Google Stitch**. Every color token, typography rule, component anatomy, and screen layout below maps directly to the Expo / React Native implementation (`constants/theme.ts`, `components/`, `app/`).

---

## 1. Design Principles & Product Rules

1. **User Stays in Control (No Silent Mutations):** Travio calculates, visualizes, warns, and suggests—never auto-reorders or alters the user's itinerary without an explicit user tap (`Apply`, `+ Add`, `Optimize Route`).
2. **Easy First (Progressive Disclosure):** Surface essential choices up front (destination, budget, days, interests, travel mode) and tuck secondary preferences (daily hours, meal allowance, start date) behind expandable cards.
3. **Live Financial & Time Clarity:** Keep remaining INR budget, stop count, total duration, and distance scannable at a glance without cluttering content cards.
4. **Full Light & Dark Mode Parity:** Every card, chip, alert, skeleton, and modal adapts seamlessly between Light (`#F5F7F9`) and Dark (`#090E1A`) canvases.
5. **Indian Travel Context:** Format all currency in Indian Rupees (`₹`) with Indian digit grouping (e.g., `₹1,500`, `₹1,25,000`), 24-hour venue timings (`09:00–17:30`), durations (`5h 49m`), and local transport modes (`Own Vehicle`, `Bike`, `Auto`, `Cab`).

---

## 2. Color System (`constants/theme.ts`)

### Brand & Accent Palette
| Token | Light Hex | Dark Hex | Usage |
| :--- | :--- | :--- | :--- |
| `primary` | `#0D7A72` | `#14B8A6` | Primary CTAs, active tabs, selected chips, progress fills |
| `primaryHover` | `#0F968C` | `#2DD4BF` | Pressed/hover accents, gradient highlights |
| `primaryDark` | `#0A5C56` | `#0F766E` | Hero gradient stops, deep emphasis |
| `primaryLight` | `#CCFBF1` | `#134E4A` | Subtle borders on soft-tinted pills |
| `primarysoft` | `#EEFBF8` | `#0B2B2A` | Tinted pill backgrounds, active tab icon capsules, city badges |
| `accent` | `#F59E0B` | `#FBBF24` | Star ratings, food breakdown segment, warm highlights |
| `accentLight` | `#FEF3C7` | `#451A03` | AI sparkles badge container, rating pill background |
| `accentDark` | `#B45309` | `#F59E0B` | Icon/text contrast inside `accentLight` |

### Surfaces, Canvas & Typography
| Token | Light Hex | Dark Hex | Usage |
| :--- | :--- | :--- | :--- |
| `background` | `#F5F7F9` | `#090E1A` | Root screen canvas |
| `backgroundAlt` | `#EDF1F5` | `#111827` | Secondary canvas regions |
| `surface` | `#FFFFFF` | `#131B2E` | Cards, headers, bottom tab bar, modals, floating docks |
| `surfaceAlt` | `#F1F5F9` | `#1C2740` | Search inputs, metric boxes, inactive icon buttons |
| `border` | `#E2E8F0` | `#25324C` | Card strokes, dividers, input borders |
| `borderLight` | `#EEF2F6` | `#1C2740` | Hairline internal card dividers |
| `textPrimary` | `#0F172A` | `#F8FAFC` | Headings, place names, primary stats |
| `textSecondary` | `#475569` | `#94A3B8` | Descriptions, metadata, subtitles |
| `textMuted` | `#94A3B8` | `#64748B` | Placeholders, minor labels, secondary timestamps |
| `textInverse` | `#FFFFFF` | `#0F172A` | Text on solid brand/contrast backgrounds |

### Semantic Status & Multi-Day Palette
| Token | Light Hex | Dark Hex | Usage |
| :--- | :--- | :--- | :--- |
| `success` / `successLight` | `#059669` / `#DCFCE7` | `#10B981` / `#064E3B` | `Free` entry badges, `On Track` budget (>=30% left), `Verified` |
| `warning` / `warningLight` | `#D97706` / `#FEF3C7` | `#FBBF24` / `#451A03` | `Tight Budget` (<30% left), `AI est.` badge, closed-day alerts |
| `danger` / `dangerLight` | `#DC2626` / `#FEE2E2` | `#F87171` / `#450A0A` | `Over Budget` (<=0% left), destructive actions, delete buttons |
| `info` / `infoLight` | `#0284C7` / `#E0F2FE` | `#38BDF8` / `#0C4A6E` | Rainy weather chips (>=60% precip), transit leg highlights |

- **Day Colors (`DAY_COLORS` 1–7):**  
  Day 1 `#0D7A72` · Day 2 `#2563EB` · Day 3 `#7C3AED` · Day 4 `#D97706` · Day 5 `#E11D48` · Day 6 `#059669` · Day 7 `#4F46E5`
- **Category Gradients (`CATEGORY_META` fallback cards):**
  - `historical`: `#78350F` → `#B45309` (`business-outline`)
  - `nature`: `#064E3B` → `#059669` (`leaf-outline`)
  - `religious`: `#4C1D95` → `#7C3AED` (`sparkles-outline`)
  - `food`: `#881337` → `#E11D48` (`restaurant-outline`)
  - `shopping`: `#701A75` → `#C026D3` (`bag-handle-outline`)
  - `adventure`: `#1E3A8A` → `#2563EB` (`trail-sign-outline`)
  - `museum`: `#0C4A6E` → `#0284C7` (`color-palette-outline`)

---

## 3. Typography, Spacing & Shape

### Font Family
- **Primary Typeface:** `Plus Jakarta Sans` (`400` Regular, `500` Medium, `600` SemiBold, `700` Bold, `800` ExtraBold), with system sans-serif fallback (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`) on web.

### Type Scale
| Style | Size / Line Height | Weight | Usage |
| :--- | :--- | :--- | :--- |
| `display` | `30 / 38` | `800` | Large display callouts |
| `hero` | `26 / 32` | `800` | Summary hero trip title |
| `title1` | `22 / 28` | `700`–`800` | Setup hero title, place detail heading |
| `title` | `20 / 26` | `700`–`800` | Section titles, day schedule heading, hero metrics |
| `title2` | `18 / 24` | `700` | Header titles, modal headers, card titles |
| `title3` | `16 / 22` | `600`–`700` | Place card names, stop names, start button |
| `subtitle` | `15 / 22` | `500` | Lead descriptions |
| `body` / `bodyMedium` / `bodyBold` | `14 / 20` | `400` / `500` / `600` | Descriptions, inputs, button labels |
| `caption` | `12 / 16` | `500`–`700` | Chips, secondary metadata, timelines |
| `tiny` | `11 / 14` | `600`–`700` | Micro labels, badges, uppercase section overlines |

### Spacing, Radii & Layout
- **Spacing Scale:** `xs: 4`, `sm: 8`, `md: 12`, `lg: 16`, `xl: 20`, `xxl: 24`, `xxxl: 32`
- **Corner Radii:** `xs: 6`, `sm: 10`, `md: 14`, `lg / card: 18`, `xl: 24`, `full: 9999` (pills)
- **Elevation:** Soft slate shadows (`rgba(15, 23, 42, 0.08)`) paired with crisp `1px` `border` strokes so surfaces remain distinct in both light and dark modes.
- **Responsive Max Width:** `760px` (`Layout.maxContentWidth`) centered horizontally on tablets and desktop web; full-width with `12–16px` horizontal gutters on phones.
- **Touch Targets:** Interactive controls maintain `>= 36–44px` minimum height.

---

## 4. Navigation & Persistent Chrome

### Top Header (`app/(tabs)/_layout.tsx`)
- **Left-Aligned Title:** Bold `18px` screen title (`Discover`, `Itinerary`, `Route Map`, `Summary`) anchored at the left corner (`headerTitleAlign: 'left'`, `flexShrink: 1`).
- **Right Action Group:**
  1. **Destination & Days Pill:** Soft-teal pill (`📍 Mysuru · 4d ⌄`) that navigates to Trip Setup (`/preferences`).
  2. **Insights Icon Button:** `36x36` circle (`bar-chart-outline`) → `/analytics`.
  3. **Saved Trips Icon Button:** `36x36` circle (`bookmark-outline`) with active indicator dot when saved trips > 0 → `/saved`.

### Bottom Tab Bar
- **4 Primary Tabs:** `Discover` (`compass`), `Itinerary` (`calendar`), `Map` (`map`), `Summary` (`wallet`).
- Active state uses an elevated soft-teal rounded pill (`44x28`, `primarysoft`) behind the icon and `primary` tint on icon + label.

### Floating Budget Dock (`components/SummaryBar.tsx`)
- Rendered at the bottom of **Discover** and **Itinerary**, floating cleanly above the tab bar.
- **Structure:**
  - Top edge: Full-width `4px` budget utilization progress bar (`success` / `warning` / `danger`).
  - Left column: Stop count pill (`3 stops`), duration & distance (`5h 49m · 7.2 km`), and bold spent vs. budget (`₹558 / ₹3,000`).
  - Right column: Status pill (`₹2,442 left` or `₹120 over`) + circular chevron button jumping directly to **Summary**.

---

## 5. Screen-by-Screen Blueprint

### A. Animated Launch & Welcome (`app/index.tsx` & `components/TravioLogo.tsx`)
- **Canvas:** Calm, theme-aware editorial paper canvas (`#F5F7F9` light / `#090E1A` dark) matching the rest of Travio seamlessly.
- **Unboxed Travel Map Choreography (`~3.1s` total, strictly under 5s):**
  1. **Topographic Map Stage (`0.00s–0.42s`):** Subtle latitude/longitude dashed hairlines and organic elevation contour curves fade smoothly in alongside a dotted route preview and Origin pin ripple.
  2. **Flight Route & Origami Emblem (`0.42s–1.60s`):** A clean top-down airplane banks gracefully along the cubic Bezier path (`lib/bezier.ts`), painting a solid `#0D7A72` -> `#F59E0B` route trail behind it while the unboxed 3-facet origami glider & horizon sun mark (`TravioEmblem`) settles gently above the center crest with a subtle ground shadow and a warm amber destination beacon pops at the finish.
  3. **Editorial Brand Reveal & Progress (`1.15s–2.85s`):** Centered `Travio.` wordmark and structured `"Your places • Your budget • Your plan"` tagline glide cleanly into place above a slim rounded teal progress bar (`"Preparing destinations & routes..."` -> `"Ready to plan your trip"`).
  4. **Primary CTA (`~3.1s`):** Progress fades out into a gradient **`Start Planning`** pill with a circular arrow badge and quiet setup caption, navigating cleanly to Trip Setup (`/preferences`).

### B. Trip Setup / Preferences (`app/preferences.tsx`)
- **Hero Card:** Compact teal gradient banner with the unboxed `<TravioLogo />` frosted pill, `"India Planner"` tag, and welcoming prompt (`"Where would you like to go?"` / `"Update your trip basics"`).
- **Card 1 — Destination:** Search bar + submit arrow button, highlighted Active Destination Card (city, state, `Verified` or `AI est.` badge, and best time to visit), plus horizontal **Popular Destinations** (`Mysuru`, `Kashmir`, `Mangaluru`, `Goa`, `Kodaikanal`, and more) and **Recent** chips. Ambiguous searches trigger a bottom sheet picker; first-time AI cities show a live polling modal (max 90s).
- **Card 2 — Budget & Days:** `1–7 Days` stepper card, editable `TOTAL TRIP BUDGET (INR)` field (`₹` amount or selected tier name), and 3 budget tier pills (`Lowest`, `Feasible`, `Best`) computed dynamically via `lib/budget.ts`.
- **Card 3 — Interests & Ride:** Multi-select interest chips with category icons + 4 equal-width Travel Mode tiles (`Own Vehicle`, `Bike`, `Auto`, `Cab`) showing per-km cost and speed.
- **Collapsible Card — Daily Hours, Meals & Dates:** Collapsed summary by default (`09:00–19:00 · ₹300/day meals`), expanding on tap to show meal allowance input, start date (`Today` / `Tomorrow` / `YYYY-MM-DD`), and `Day Start` / `Day End` time chips.
- **Sticky Bottom Bar:** Live preview text (`Mysuru · 1 Day · ₹3,000 budget`), optional `Clear Stops` link in edit mode, and primary CTA (`Explore {City}` / `Save Changes`).

### C. Discover Places (`app/(tabs)/discover.tsx` & `components/PlaceCard.tsx`)
- **Sticky Filter Header:**
  - Rounded pill search bar (`Search {City} places...`).
  - Horizontal category chip row (`All`, `Historical`, `Nature`, `Religious`, `Food`, `Shopping`, `Adventure`, `Museum`).
  - Compact count + sort strip (`21 places` | `Best match`, `Cheapest`, `Nearest`, `Top rated`).
  - Users simply select the places they want (`+ Add` / `✓ Day X`), and `lib/schedulePlanner.ts` automatically arranges selected stops across trip days by opening/closing times and nearest road distance.
- **PlaceCard Anatomy:**
  - `164px` photo header (or category gradient fallback) with bottom dark scrim, top-left glass category pill, top-right rating (`★ 4.8`) and `XX% match` pills.
  - Title row with `Verified` chip or tappable `AI est.` badge (opens `AiInfoModal`).
  - 2-line description + optional closed-day / seasonal alert badges.
  - Bottom footer row: inline facts (`Free` / `₹100` · `90m` · `09:00–17:30`) + prominent `+ Add` / `✓ Day X` toggle pill.
  - Tapping the card opens `Place Detail` (`/place-detail`).

### D. My Itinerary (`app/(tabs)/itinerary.tsx` & `components/StopItem.tsx`)
- **Unified All-Stops Timeline:** Displays all planned stops across the trip in one scrollable timeline (no top day-tabs bar), with inline day-section dividers (`Day X`, cost, duration, `WeatherChip`, and `Optimize` pill) shown when stops span multiple days.
- **Warnings & Smart Suggestions:** Collapsible `WarningBanner` (budget/closing/time alerts) and dismissible `SuggestionsCard` with 1-tap `Apply` actions.
- **Itinerary Header:** `Your Itinerary` + stop count & total km + `WeatherChip` + pill action strip (`AI Plan`, `Optimize Route`).
- **Draggable Timeline (`StopItem`):**
  - Left column: Day-colored numbered circular node + vertical connector line + dashed travel leg chip (`2.4 km · ~8m travel`).
  - 2-row card: Row 1 has time slot pill (`10:00 – 12:00`), tappable place title, and drag grip (`reorder-three`); Row 2 has entry fee badge, category badge, editable duration pill (`90m ✎`), move-day icon (multi-day), and delete icon.
- **Empty State:** Includes an inviting `"Generate with AI"` card (`AiPlanModal`) plus `"Browse Places"` CTA.

### E. Interactive Route Map (`app/(tabs)/map.tsx` & `components/TripMap.tsx`)
- **Full-Bleed Map Canvas:** Leaflet + OpenStreetMap tiles with numbered day-colored circle pins (`getDayColor(day)`) and matching per-day colored OSRM road polylines (dashed when approximate).
- **Single Top Overlay Row:** Horizontal day filter pills (`All Days`, `Day 1`, ...).
- **Collapsible Bottom Route Sheet:** Drag/tap handle, active filter summary (`All Days · 3 stops · 7.2 km · 19m travel`), `Itinerary` shortcut pill, and horizontal scrollable stop chips (tapping focuses marker popup; active chip exposes info icon to open `Place Detail`).

### F. Trip Summary (`app/(tabs)/summary.tsx`)
- **Hero Card:** Deep teal gradient card with status badge (`On Track` / `Tight Budget` / `Over Budget`), inline budget utilization `ProgressBar`, and 2x2 metrics grid (`Estimated`, `Remaining`, `Total Time`, `Distance`).
- **Cost Breakdown Card:** Stacked color segment bar + icon legend rows for Entry Tickets, Transport, and Daily Meals (plus `Insights →` link).
- **Notices & Daily Schedule:** Warning card (when active) + full multi-day vertical timeline with day-colored dots, time ranges, fees, and tappable rows to inspect place details.
- **Actions:** `Save Trip` (shows toast with `"View →"` shortcut), `Share`, and `Start a New Trip`.

### G. Supporting Screens & Modals
- **Place Detail (`app/place-detail.tsx`):** Modal header with close button, `220px` hero image/gradient, rating/popularity card, 3-column Visit Essentials grid (`Entry`, `Duration`, `Hours`), closed/seasonal alerts, `"Report info"` link (`ReportModal`), and sticky footer with multi-day selector + `Add to / Remove from` CTA.
- **Saved Trips (`app/saved.tsx`):** Saved itinerary cards with city pill, 3-column metrics (`Duration`, `Stops`, `Est. Cost`), `Open Trip` primary button, and `Copy` / `Rename` / `Delete` icon buttons.
- **Trip Insights (`app/analytics.tsx`):** Responsive 2x2 Insight Cards (`Cheapest Category`, `Top Free Spot`, `Best Value`, `Avg Visit Time`), Category Bar Chart, Cost Breakdown Donut, Visit Duration horizontal bars, and interactive Entry Fee vs. Popularity bubble plot.

---

## 6. Using This File in Google Stitch

When prompting **Google Stitch** to prototype new features or generate screen variations for Travio, include:

- **Style Anchor:** *"Follow `design.md` — Calm Editorial Travel Studio aesthetic, `Plus Jakarta Sans` font, deep botanical teal `#0D7A72` (dark `#14B8A6`) primary, warm amber `#F59E0B` accents, `#F5F7F9` light / `#090E1A` dark canvas, `18px` card radii, crisp `1px` borders, `44px+` touch targets."*
- **Domain Constraints:** *"Use Indian Rupees (`₹`) with Indian grouping, 24h open/close timings, and keep the user in control (preview suggestions with explicit Apply buttons, never auto-mutate)."*
- **Layout Constraint:** *"Ensure all tabs use a left-aligned header title paired with the right-side `City · Xd` pill and icon actions, plus the compact floating `SummaryBar` dock above the bottom tab bar on Discover and Itinerary."*
