/**
 * Seed Script: seed-mysuru.ts
 * Loads data/places.json into Supabase cities and places tables as source 'verified'.
 * Uses dollar quoting ($$...$$) for all SQL string literals to guarantee apostrophe safety.
 *
 * Usage:
 *   1. Direct API seed (requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY):
 *      $ npx tsx scripts/seed-mysuru.ts
 *
 *   2. Generate SQL seed file (supabase/seed.sql):
 *      $ npx tsx scripts/seed-mysuru.ts --sql
 */

import * as fs from 'fs';
import * as path from 'path';

interface PlaceJson {
  id: string;
  name: string;
  city: string;
  category: string;
  lat: number;
  lng: number;
  description: string;
  entryFee: number;
  avgVisitMins: number;
  openTime: string;
  closeTime: string;
  popularity: number;
  rating: number;
  imageUrl?: string;
  needsVerification?: boolean;
}

interface CityMeta {
  slug: string;
  name: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
  bestTimeToVisit: string;
  typicalDailyBudgetHint: number;
}

interface PlaceEnrichment {
  foreignerFee?: number | null;
  closedDays?: number[];
  seasonalNote?: string | null;
}

const CITY_METADATA: Record<string, CityMeta> = {
  Mysuru: {
    slug: 'mysuru-karnataka',
    name: 'Mysuru',
    region: 'Karnataka',
    country: 'India',
    lat: 12.2958,
    lng: 76.6394,
    bestTimeToVisit: 'October to March for pleasant sightseeing and Dasara celebrations',
    typicalDailyBudgetHint: 1500,
  },
  Srirangapatna: {
    slug: 'srirangapatna-karnataka',
    name: 'Srirangapatna',
    region: 'Karnataka',
    country: 'India',
    lat: 12.4224,
    lng: 76.6934,
    bestTimeToVisit: 'October to March',
    typicalDailyBudgetHint: 1200,
  },
  Melkote: {
    slug: 'melkote-karnataka',
    name: 'Melkote',
    region: 'Karnataka',
    country: 'India',
    lat: 12.6644,
    lng: 76.6534,
    bestTimeToVisit: 'October to March',
    typicalDailyBudgetHint: 1000,
  },
  Somanathapura: {
    slug: 'somanathapura-karnataka',
    name: 'Somanathapura',
    region: 'Karnataka',
    country: 'India',
    lat: 12.2748,
    lng: 76.9029,
    bestTimeToVisit: 'October to March',
    typicalDailyBudgetHint: 1000,
  },
};

const PLACE_ENRICHMENTS: Record<string, PlaceEnrichment> = {
  'Mysore Palace': {
    foreignerFee: 1000,
    closedDays: [],
    seasonalNote: 'Illumination on Sundays and public holidays from 19:00 to 19:45',
  },
  'Jaganmohan Palace': {
    foreignerFee: 150,
    closedDays: [],
    seasonalNote: null,
  },
  'Chamundi Hill': {
    foreignerFee: 0,
    closedDays: [],
    seasonalNote: 'Peak rush during Chamundeshwari Vardhanti and Friday mornings',
  },
  'Sri Chamundeshwari Temple': {
    foreignerFee: 0,
    closedDays: [],
    seasonalNote: 'Special darshan queues available; dress code enforced',
  },
  'Nandi Statue': {
    foreignerFee: 0,
    closedDays: [],
    seasonalNote: null,
  },
  'Devaraja Market': {
    foreignerFee: 0,
    closedDays: [],
    seasonalNote: 'Best visited in the morning for fresh flowers, silk, and spices',
  },
  "St. Philomena's Church": {
    foreignerFee: 0,
    closedDays: [],
    seasonalNote: null,
  },
  'Brindavan Gardens': {
    foreignerFee: 100,
    closedDays: [],
    seasonalNote: 'Musical fountain show starts after sunset around 18:30 to 19:30',
  },
  'Mysore Zoo': {
    foreignerFee: 300,
    closedDays: [2], // Tuesday
    seasonalNote: 'Closed on Tuesdays. Electric battery vehicles available inside',
  },
  'Karanji Lake': {
    foreignerFee: 100,
    closedDays: [2], // Tuesday
    seasonalNote: 'Closed on Tuesdays. Walk-through aviary and butterfly park',
  },
  'Lalitha Mahal Palace': {
    foreignerFee: 100,
    closedDays: [],
    seasonalNote: 'Heritage palace hotel; high tea served in the afternoon',
  },
  'Railway Museum': {
    foreignerFee: 100,
    closedDays: [1], // Monday
    seasonalNote: 'Closed on Mondays. Mini toy train ride for children',
  },
  'Folklore Museum (Jayalakshmi Vilas Mansion)': {
    foreignerFee: 50,
    closedDays: [0], // Sunday
    seasonalNote: 'Closed on Sundays and University holidays',
  },
  "Tipu Sultan's Summer Palace (Srirangapatna)": {
    foreignerFee: 300,
    closedDays: [],
    seasonalNote: 'ASI protected monument with intricate teakwood carvings',
  },
  'Ranganathittu Bird Sanctuary': {
    foreignerFee: 500,
    closedDays: [],
    seasonalNote: 'Best migratory bird sighting between November and June; boating available',
  },
  "Gumbaz (Tipu's Tomb)": {
    foreignerFee: 200,
    closedDays: [],
    seasonalNote: 'Mausoleum of Tipu Sultan and Hyder Ali surrounded by Lalbagh garden',
  },
  Melkote: {
    foreignerFee: 0,
    closedDays: [],
    seasonalNote: 'Famous for Cheluvanarayana Swamy temple and Puliyogare prasadam',
  },
  'Somanathapura Temple': {
    foreignerFee: 300,
    closedDays: [],
    seasonalNote: 'UNESCO World Heritage Site with 13th-century Hoysala soapstone carvings',
  },
};

/**
 * Returns a PostgreSQL dollar-quoted string literal ($$...$$).
 * Dollar-quoting avoids all escaping bugs with apostrophes, single quotes, and special characters.
 */
function sqlString(val: string | null | undefined): string {
  if (val === null || val === undefined) {
    return 'NULL';
  }
  return `$$${val}$$`;
}

function generateSqlSeed(places: PlaceJson[]): string {
  const lines: string[] = [
    '-- Travio Verified Places Seed Data',
    '-- India-Only Schema: All amounts in INR (no currency column)',
    '-- Dollar quoting ($$...$$) used for all string literals for robust apostrophe safety',
    '-- Safe to run multiple times: ON CONFLICT (slug) DO NOTHING for cities, guarded inserts for places',
    '',
    'BEGIN;',
    '',
  ];

  // Group places by city
  const citiesInJson = Array.from(new Set(places.map((p) => p.city)));

  for (const cityName of citiesInJson) {
    const meta = CITY_METADATA[cityName] || {
      slug: `${cityName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-karnataka`,
      name: cityName,
      region: 'Karnataka',
      country: 'India',
      lat: 12.2958,
      lng: 76.6394,
      bestTimeToVisit: 'October to March',
      typicalDailyBudgetHint: 1500,
    };

    lines.push(`-- City: ${meta.name}`);
    lines.push(`INSERT INTO cities (`);
    lines.push(`    id, slug, name, region, country, lat, lng, status, source, best_time_to_visit, typical_daily_budget_hint, generated_at, last_refreshed_at, search_count`);
    lines.push(`) VALUES (`);
    lines.push(`    gen_random_uuid(),`);
    lines.push(`    ${sqlString(meta.slug)},`);
    lines.push(`    ${sqlString(meta.name)},`);
    lines.push(`    ${sqlString(meta.region)},`);
    lines.push(`    ${sqlString(meta.country)},`);
    lines.push(`    ${meta.lat},`);
    lines.push(`    ${meta.lng},`);
    lines.push(`    $$ready$$,`);
    lines.push(`    $$verified$$,`);
    lines.push(`    ${sqlString(meta.bestTimeToVisit)},`);
    lines.push(`    ${meta.typicalDailyBudgetHint},`);
    lines.push(`    now(),`);
    lines.push(`    now(),`);
    lines.push(`    100`);
    lines.push(`) ON CONFLICT (slug) DO NOTHING;`);
    lines.push('');

    // Insert places for this city with existence guard
    const cityPlaces = places.filter((p) => p.city === cityName);
    lines.push(`-- Places for ${meta.name} (${cityPlaces.length} places)`);

    for (const place of cityPlaces) {
      const enrichment = PLACE_ENRICHMENTS[place.name] || {};
      const foreignerFeeSql =
        enrichment.foreignerFee !== undefined && enrichment.foreignerFee !== null
          ? `${enrichment.foreignerFee}`
          : 'NULL';
      const closedDays = enrichment.closedDays || [];
      const closedDaysSql =
        closedDays.length > 0 ? `{${closedDays.join(',')}}` : '{}';

      lines.push(`INSERT INTO places (`);
      lines.push(`    city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification`);
      lines.push(`)`);
      lines.push(`SELECT`);
      lines.push(`    c.id,`);
      lines.push(`    ${sqlString(place.name)},`);
      lines.push(`    ${sqlString(place.category)},`);
      lines.push(`    ${place.lat},`);
      lines.push(`    ${place.lng},`);
      lines.push(`    ${sqlString(place.description)},`);
      lines.push(`    ${place.entryFee},`);
      lines.push(`    ${foreignerFeeSql},`);
      lines.push(`    ${place.avgVisitMins},`);
      lines.push(`    ${sqlString(place.openTime)},`);
      lines.push(`    ${sqlString(place.closeTime)},`);
      lines.push(`    '${closedDaysSql}'::int[],`);
      lines.push(`    ${sqlString(enrichment.seasonalNote)},`);
      lines.push(`    ${place.popularity},`);
      lines.push(`    ${place.rating},`);
      lines.push(`    ${sqlString(place.imageUrl)},`);
      lines.push(`    $$verified$$,`);
      lines.push(`    1.0,`);
      lines.push(`    ${place.needsVerification ? 'true' : 'false'}`);
      lines.push(`FROM cities c`);
      lines.push(`WHERE c.slug = ${sqlString(meta.slug)}`);
      lines.push(`  AND NOT EXISTS (`);
      lines.push(`      SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = ${sqlString(place.name)}`);
      lines.push(`  );`);
    }

    lines.push('');
  }

  lines.push('COMMIT;');
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const placesJsonPath = path.resolve(process.cwd(), 'data/places.json');
  if (!fs.existsSync(placesJsonPath)) {
    console.error(`places.json not found at: ${placesJsonPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(placesJsonPath, 'utf8');
  const places: PlaceJson[] = JSON.parse(raw);
  console.log(`Loaded ${places.length} places from ${placesJsonPath}`);

  // Generate SQL seed file
  const sqlContent = generateSqlSeed(places);
  const outSqlPath = path.resolve(process.cwd(), 'supabase/seed.sql');
  fs.writeFileSync(outSqlPath, sqlContent, 'utf8');
  console.log(`Successfully generated SQL seed: ${outSqlPath}`);

  // If SUPABASE credentials are provided, also seed via REST API
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceRoleKey) {
    console.log(`Seeding directly to Supabase project at ${supabaseUrl}...`);
    const citiesInJson = Array.from(new Set(places.map((p) => p.city)));
    for (const cityName of citiesInJson) {
      const meta = CITY_METADATA[cityName] || {
        slug: `${cityName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-karnataka`,
        name: cityName,
        region: 'Karnataka',
        country: 'India',
        lat: 12.2958,
        lng: 76.6394,
        bestTimeToVisit: 'October to March',
        typicalDailyBudgetHint: 1500,
      };

      const cityRes = await fetch(`${supabaseUrl}/rest/v1/cities`, {
        method: 'POST',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation',
        },
        body: JSON.stringify({
          slug: meta.slug,
          name: meta.name,
          region: meta.region,
          country: meta.country,
          lat: meta.lat,
          lng: meta.lng,
          best_time_to_visit: meta.bestTimeToVisit,
          typical_daily_budget_hint: meta.typicalDailyBudgetHint,
          status: 'ready',
          source: 'verified',
          generated_at: new Date().toISOString(),
          last_refreshed_at: new Date().toISOString(),
          search_count: 100,
        }),
      });

      if (!cityRes.ok) {
        console.error(`Failed to upsert city ${meta.name}:`, await cityRes.text());
        continue;
      }

      const [cityRecord] = (await cityRes.json()) as Array<{ id: string }>;
      const cityId = cityRecord.id;

      // Delete old places and insert verified
      await fetch(`${supabaseUrl}/rest/v1/places?city_id=eq.${cityId}`, {
        method: 'DELETE',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      });

      const cityPlaces = places
        .filter((p) => p.city === cityName)
        .map((p) => {
          const enrichment = PLACE_ENRICHMENTS[p.name] || {};
          return {
            city_id: cityId,
            name: p.name,
            category: p.category,
            lat: p.lat,
            lng: p.lng,
            description: p.description,
            entry_fee: p.entryFee,
            foreigner_fee: enrichment.foreignerFee ?? null,
            avg_visit_mins: p.avgVisitMins,
            open_time: p.openTime,
            close_time: p.closeTime,
            closed_days: enrichment.closedDays || [],
            seasonal_note: enrichment.seasonalNote ?? null,
            popularity: p.popularity,
            rating: p.rating,
            image_url: p.imageUrl || null,
            source: 'verified',
            confidence: 1.0,
            needs_verification: p.needsVerification ?? false,
            report_count: 0,
          };
        });

      const placesRes = await fetch(`${supabaseUrl}/rest/v1/places`, {
        method: 'POST',
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cityPlaces),
      });

      if (placesRes.ok) {
        console.log(`Seeded ${cityPlaces.length} verified places for ${meta.name}`);
      } else {
        console.error(`Failed to insert places for ${meta.name}:`, await placesRes.text());
      }
    }
  } else {
    console.log('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY not set in env; run seed via SQL:');
    console.log(`  supabase db execute --file ${outSqlPath}`);
    console.log('  or copy & paste into the Supabase Dashboard SQL Editor.');
  }
}

main().catch((err) => {
  console.error('Seed execution error:', err);
  process.exit(1);
});
