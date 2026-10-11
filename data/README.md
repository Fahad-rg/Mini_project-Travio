# Travio — Tourism Places Dataset (Mysuru & Vicinity)

This folder contains curated geographical, pricing, scheduling, and descriptive data for tourist destinations in and around Mysuru (`data/places.json`) used by the **Travio** mobile app.

---

## ⚠️ Verification Notice
> [!IMPORTANT]
> **All ticket fees (INR), visiting hours, operating holidays, and parking/camera rules in this dataset must be verified against official Karnataka Tourism, Archaeological Survey of India (ASI), Mysore Palace Board, and Zoo Authority of Karnataka sources before the final college demo and production release.**

Places flagged with `"needsVerification": true` indicate estimates compiled from recent travel guides and require confirmation of exact current pricing and seasonal timing adjustments (e.g., special darshan timings, fountain timings at Brindavan Gardens, or student discount policies).

---

## Data Schema & Conventions
Each record conforms to the `Place` interface defined in `types/index.ts`:

- `id`: Unique kebab-cased slug (e.g. `mysore-palace`)
- `name`: Official attraction title
- `city`: Locality / city (Mysuru, Srirangapatna, Melkote, Somanathapura)
- `category`: One of `'historical'`, `'nature'`, `'religious'`, `'food'`, `'shopping'`, `'adventure'`, `'museum'`
- `lat`, `lng`: Decimal degree GPS coordinates (GRS80/WGS84 ellipsoid)
- `entryFee`: General admission fee per adult in Indian Rupees (INR)
- `avgVisitMins`: Average tourist dwell time in minutes
- `openTime`, `closeTime`: Operating window in 24-hour `"HH:mm"` string format
- `popularity`: 1-5 integer metric
- `rating`: 1-5 float rating
- `needsVerification`: Boolean flag indicating if pricing/timings need final validation
