/**
 * Seed Script: seed-mysuru.ts
 * Loads data/places.json into Supabase cities and places tables as source 'verified'.
 *
 * Usage:
 *   1. Direct API seed (requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY):
 *      $ npx ts-node scripts/seed-mysuru.ts
 *
 *   2. Generate SQL seed file (supabase/seed.sql):
 *      $ npx ts-node scripts/seed-mysuru.ts --sql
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
  currency: string;
}

const CITY_METADATA: Record<string, CityMeta> = {
  Mysuru: {
    slug: 'mysuru-in',
    name: 'Mysuru',
    region: 'Karnataka',
    country: 'India',
    lat: 12.2958,
    lng: 76.6394,
    currency: 'INR',
  },
  Srirangapatna: {
    slug: 'srirangapatna-in',
    name: 'Srirangapatna',
    region: 'Karnataka',
    country: 'India',
    lat: 12.4224,
    lng: 76.6934,
    currency: 'INR',
  },
  Melkote: {
    slug: 'melkote-in',
    name: 'Melkote',
    region: 'Karnataka',
    country: 'India',
    lat: 12.6644,
    lng: 76.6534,
    currency: 'INR',
  },
  Somanathapura: {
    slug: 'somanathapura-in',
    name: 'Somanathapura',
    region: 'Karnataka',
    country: 'India',
    lat: 12.2748,
    lng: 76.9029,
    currency: 'INR',
  },
};

function escapeSql(str: string): string {
  return str.replace(/'/g, "''");
}

function generateSqlSeed(places: PlaceJson[]): string {
  const lines: string[] = [
    '-- Travio Verified Places Seed Data',
    '-- Generated from data/places.json',
    '',
    'BEGIN;',
    '',
  ];

  // Group places by city
  const citiesInJson = Array.from(new Set(places.map((p) => p.city)));

  for (const cityName of citiesInJson) {
    const meta = CITY_METADATA[cityName] || {
      slug: `${cityName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-in`,
      name: cityName,
      region: 'Karnataka',
      country: 'India',
      lat: 12.2958,
      lng: 76.6394,
      currency: 'INR',
    };

    lines.push(`-- City: ${meta.name}`);
    lines.push(`INSERT INTO cities (`);
    lines.push(`    id, slug, name, region, country, lat, lng, currency, status, source, generated_at, last_refreshed_at, search_count`);
    lines.push(`) VALUES (`);
    lines.push(`    gen_random_uuid(),`);
    lines.push(`    '${escapeSql(meta.slug)}',`);
    lines.push(`    '${escapeSql(meta.name)}',`);
    lines.push(`    '${escapeSql(meta.region)}',`);
    lines.push(`    '${escapeSql(meta.country)}',`);
    lines.push(`    ${meta.lat},`);
    lines.push(`    ${meta.lng},`);
    lines.push(`    '${meta.currency}',`);
    lines.push(`    'ready',`);
    lines.push(`    'verified',`);
    lines.push(`    now(),`);
    lines.push(`    now(),`);
    lines.push(`    100`);
    lines.push(`) ON CONFLICT (slug) DO UPDATE SET`);
    lines.push(`    status = 'ready',`);
    lines.push(`    source = 'verified',`);
    lines.push(`    last_refreshed_at = now();`);
    lines.push('');

    // Insert places for this city
    const cityPlaces = places.filter((p) => p.city === cityName);
    lines.push(`-- Places for ${meta.name} (${cityPlaces.length} places)`);

    for (const place of cityPlaces) {
      lines.push(`INSERT INTO places (`);
      lines.push(`    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification`);
      lines.push(`) VALUES (`);
      lines.push(`    (SELECT id FROM cities WHERE slug = '${escapeSql(meta.slug)}'),`);
      lines.push(`    '${escapeSql(place.name)}',`);
      lines.push(`    '${escapeSql(place.category)}',`);
      lines.push(`    ${place.lat},`);
      lines.push(`    ${place.lng},`);
      lines.push(`    '${escapeSql(place.description)}',`);
      lines.push(`    ${place.entryFee},`);
      lines.push(`    ${place.avgVisitMins},`);
      lines.push(`    '${escapeSql(place.openTime)}',`);
      lines.push(`    '${escapeSql(place.closeTime)}',`);
      lines.push(`    '{}',`);
      lines.push(`    ${place.popularity},`);
      lines.push(`    ${place.rating},`);
      lines.push(place.imageUrl ? `'${escapeSql(place.imageUrl)}',` : `NULL,`);
      lines.push(`    'verified',`);
      lines.push(`    1.0,`);
      lines.push(`    ${place.needsVerification ? 'true' : 'false'}`);
      lines.push(`);`);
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
        slug: `${cityName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-in`,
        name: cityName,
        region: 'Karnataka',
        country: 'India',
        lat: 12.2958,
        lng: 76.6394,
        currency: 'INR',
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
          currency: meta.currency,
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
        .map((p) => ({
          city_id: cityId,
          name: p.name,
          category: p.category,
          lat: p.lat,
          lng: p.lng,
          description: p.description,
          entry_fee: p.entryFee,
          avg_visit_mins: p.avgVisitMins,
          open_time: p.openTime,
          close_time: p.closeTime,
          closed_days: [],
          popularity: p.popularity,
          rating: p.rating,
          image_url: p.imageUrl || null,
          source: 'verified',
          confidence: 1.0,
          needs_verification: p.needsVerification ?? false,
          report_count: 0,
        }));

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
