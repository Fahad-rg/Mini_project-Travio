# Travio Supabase Backend

Travio uses a serverless Supabase backend with an Edge Function and Google Gemini to resolve, research, and cache tourism destinations globally. Once any user searches for a destination (e.g., *"Manali"* or *"Ooty"*), Gemini gathers facts grounded with Google Search, validates the attractions, and saves them to the shared database so all future tourists benefit from instant cache hits.

---

## Architecture Overview

```
 Tourist Request ("Manali")
          │
          ▼
┌──────────────────────────────────────────────┐
│  Supabase Edge Function: resolve-destination │
├──────────────────────────────────────────────┤
│ 1. Validate & Sanitize Input (2-80 chars)    │
│ 2. Nominatim Geocoding (OSM)                 │
│    └── Not found? ──> Return { status: 'not_found' } (Zero Gemini cost)
│ 3. Check Database Cache (cities table)       │
│    └── Fresh (<90 days)? ──> Increment count, return cached cityId
│    └── Generating (<2 min)? ──> Return { status: 'generating' }
│ 4. Verify IP Rate Limit (Max 5 new/day)      │
│ 5. Set status: 'generating'                  │
│ 6. Invoke Gemini (Google Search Grounding)   │
│    └── Top 15-25 tourist places              │
│    └── 40s timeout, response validation      │
│ 7. Filter & Clean Places                     │
│    └── Distance <= 60 km from center         │
│    └── Sane fees (0-50k), times, durations   │
│    └── Deduplicate by normalized name        │
│    └── Require >= 5 valid places (else fail) │
│ 8. Insert Places & Update City Status        │
│    └── source: 'ai', needs_verification      │
│    └── Return { status: 'ready', cityId }    │
└──────────────────────────────────────────────┘
          │
          ▼
┌──────────────────────────────────────────────┐
│       PostgreSQL Database with RLS           │
│  - cities (Public read-only)                 │
│  - places (Public read-only)                 │
│  - place_reports (Public insert)             │
│  - generation_rate_limits (Service role)     │
└──────────────────────────────────────────────┘
```

---

## Prerequisites

1. A [Supabase account](https://supabase.com) (free tier is sufficient).
2. [Supabase CLI](https://supabase.com/docs/guides/cli) installed (`npm install -g supabase` or via Scoop/Homebrew).
3. A [Google Gemini API Key](https://aistudio.google.com/app/apikey).

---

## Step-by-Step Setup

### Step 1: Create a Supabase Project

1. Log in to [database.new](https://database.new) to create a new project.
2. Note your **Project Reference ID**, **Project URL** (`https://<project-ref>.supabase.co`), and **Anon Key** from Project Settings > API.
3. Link your local project using the Supabase CLI:
   ```bash
   supabase login
   supabase link --project-ref <your-project-ref>
   ```

---

### Step 2: Apply the Database Migration

Run the initial schema migration which sets up `cities`, `places`, `place_reports`, `generation_rate_limits`, and Row Level Security (RLS) policies:

**Option A (Using Supabase CLI):**
```bash
supabase db push
```

**Option B (Using the Supabase Dashboard):**
1. Open the **SQL Editor** in your Supabase dashboard.
2. Paste the contents of [`supabase/migrations/001_init.sql`](./migrations/001_init.sql).
3. Click **Run**.

---

### Step 3: Seed Verified Places

Seed Mysuru and neighbouring destinations into the database as `source: 'verified'`:

**Option A (Using Supabase Dashboard SQL Editor):**
1. Open the **SQL Editor** in your Supabase dashboard.
2. Copy the contents of [`supabase/seed.sql`](./seed.sql) and click **Run**.

**Option B (Using the Node Seed Script):**
```bash
# In project root
export SUPABASE_URL="https://<your-project-ref>.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="<your-service-role-key>"
node scripts/seed-mysuru.ts
```

---

### Step 4: Configure Edge Function Secrets

Set the required environment secrets in Supabase. **Never commit API keys to git or app code.**

```bash
# Set Gemini API key
supabase secrets set GEMINI_API_KEY="your-gemini-api-key"

# (Optional) Override Gemini model (defaults to gemini-2.5-flash)
supabase secrets set GEMINI_MODEL="gemini-2.5-flash"
```

Verify secrets are set:
```bash
supabase secrets list
```

---

### Step 5: Deploy the Edge Functions

Deploy the edge functions:

```bash
# 1. Destination resolver (researches and caches cities + places)
supabase functions deploy resolve-destination --no-verify-jwt

# 2. Plan from text (crafts AI itineraries from a user's natural language sentence)
supabase functions deploy plan-from-text --no-verify-jwt
```

The function endpoints will be:
- `https://<project-ref>.supabase.co/functions/v1/resolve-destination`
- `https://<project-ref>.supabase.co/functions/v1/plan-from-text`

---

## Step 6: Testing with cURL

Replace `<PROJECT_REF>` and `<ANON_KEY>` with your credentials.

### Test 1: Plan Itinerary from a Sentence ("plan-from-text")
```bash
curl -i -X POST "https://<PROJECT_REF>.supabase.co/functions/v1/plan-from-text" \
  -H "Authorization: Bearer <ANON_KEY>" \
  -H "apikey: <ANON_KEY>" \
  -H "Content-Type: application/json" \
  -d '{
    "userText": "2 days in Mysuru, heritage and palaces, budget under 2000",
    "cityId": "mysuru-karnataka-in",
    "preferences": {
      "city": "Mysuru",
      "budget": 2000,
      "days": 2,
      "travelMode": "auto"
    }
  }'
```

**Expected Response:**
```json
{
  "status": "success",
  "plan": {
    "title": "Mysuru Royal Heritage & Highlights",
    "notes": "Focused on royal heritage, grand palaces, and scenic surroundings.",
    "stops": [
      { "placeId": "mysore-palace", "day": 1, "reason": "Grand royal architecture" },
      { "placeId": "jaganmohan-palace", "day": 1, "reason": "Famous art gallery" },
      { "placeId": "chamundi-hill", "day": 2, "reason": "Scenic panoramic viewpoint" }
    ]
  }
}
```

---

### Test 1: Resolve a Real Destination ("Manali")
```bash
curl -i -X POST "https://<PROJECT_REF>.supabase.co/functions/v1/resolve-destination" \
  -H "Authorization: Bearer <ANON_KEY>" \
  -H "apikey: <ANON_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"query": "Manali"}'
```

**Expected Response (First call — Generates via Gemini):**
```json
{
  "status": "ready",
  "cityId": "a1b2c3d4-...",
  "slug": "manali-in",
  "name": "Manali",
  "placesCount": 16,
  "elapsedMs": 7240
}
```

**Second Call for "Manali" (Instant Cache Hit):**
```json
{
  "status": "ready",
  "cityId": "a1b2c3d4-...",
  "slug": "manali-in",
  "name": "Manali",
  "cached": true
}
```

---

### Test 2: Test a Nonsense Query (Zero AI Cost)
```bash
curl -i -X POST "https://<PROJECT_REF>.supabase.co/functions/v1/resolve-destination" \
  -H "Authorization: Bearer <ANON_KEY>" \
  -H "apikey: <ANON_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"query": "xkjhsdf78234zz"}'
```

**Expected Response (Geocoding rejects before calling Gemini):**
```json
{
  "status": "not_found",
  "query": "xkjhsdf78234zz"
}
```

---

### Test 3: Test Input Validation (< 2 characters)
```bash
curl -i -X POST "https://<PROJECT_REF>.supabase.co/functions/v1/resolve-destination" \
  -H "Authorization: Bearer <ANON_KEY>" \
  -H "apikey: <ANON_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"query": "a"}'
```

**Expected Response (HTTP 400 Bad Request):**
```json
{
  "status": "error",
  "error": "Query is too short. Please provide at least 2 characters."
}
```

---

## Local Development & Unit Tests

To run the Deno unit tests for validation and slug generation:

```bash
deno test supabase/functions/_shared/utils_test.ts
```

To run Jest unit tests (compatible with the Expo project):

```bash
npm test lib/__tests__/destinationUtils.test.ts
```

---

## Row Level Security (RLS) Policy Summary

| Table | Operation | Role | Policy | Description |
|---|---|---|---|---|
| `cities` | `SELECT` | `anon`, `authenticated` | `USING (true)` | Any app user can view available cities |
| `cities` | `INSERT/UPDATE/DELETE` | `anon` | **Blocked** | Only Edge Function (`service_role`) can mutate |
| `places` | `SELECT` | `anon`, `authenticated` | `USING (true)` | Any app user can view places |
| `places` | `INSERT/UPDATE/DELETE` | `anon` | **Blocked** | Only Edge Function (`service_role`) can mutate |
| `place_reports` | `INSERT` | `anon`, `authenticated` | `WITH CHECK (true)` | Tourists can submit corrections/reports |
| `place_reports` | `SELECT` | `anon` | **Blocked** | Only moderators/service role can view reports |
| `generation_rate_limits` | All | `anon` | **Blocked** | Internal function quota tracking |
