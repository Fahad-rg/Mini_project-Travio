// Supabase Edge Function: resolve-destination
// Resolves Indian tourist destinations by querying cache, geocoding with Nominatim (countrycodes=in),
// handling ambiguous multi-state matches, and invoking Gemini for AI-grounded India tourism research.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { corsHeaders } from '../_shared/cors.ts';
import {
  buildSlug,
  checkAmbiguousStates,
  extractCanonicalName,
  extractState,
  isWithinIndia,
  NominatimRawItem,
  sanitizeQuery,
  validateAndCleanPlaces,
} from '../_shared/utils.ts';

interface RequestBody {
  query?: unknown;
  state?: unknown;
  lat?: unknown;
  lng?: unknown;
}

Deno.serve(async (req: Request): Promise<Response> => {
  // 1. Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const startTime = Date.now();
  let clientIp = 'unknown';

  try {
    clientIp =
      req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      req.headers.get('cf-connecting-ip') ||
      req.headers.get('x-real-ip') ||
      'unknown';

    // 2. Validate HTTP method
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ status: 'error', error: 'Method not allowed. Use POST.' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 3. Parse and validate input query
    let body: RequestBody;
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ status: 'error', error: 'Invalid JSON request body.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const validation = sanitizeQuery(body?.query);
    if (!validation.valid) {
      return new Response(
        JSON.stringify({ status: 'error', error: validation.error }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const query = validation.query;
    const selectedState = typeof body?.state === 'string' ? body.state.trim() : undefined;

    console.log(
      JSON.stringify({
        level: 'info',
        event: 'query_received',
        query,
        selectedState,
        clientIp,
      })
    );

    // 4. Initialize Supabase Admin client
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error(
        JSON.stringify({
          level: 'error',
          event: 'missing_supabase_env',
          message: 'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing from environment',
        })
      );
      return new Response(
        JSON.stringify({ status: 'error', error: 'Backend server configuration error.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 5. Geocode with Nominatim restricted to India (countrycodes=in)
    const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      query
    )}&format=json&limit=10&addressdetails=1&countrycodes=in`;

    let geocodeResults: NominatimRawItem[] = [];
    try {
      const geoRes = await fetch(nominatimUrl, {
        headers: {
          'User-Agent':
            'Travio-Tourism-Planner/1.0 (mini-project-backend; travel-planner@travio.app)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(10000), // 10s timeout
      });

      if (geoRes.ok) {
        geocodeResults = await geoRes.json();
      }
    } catch (geoErr) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          event: 'nominatim_fetch_failed',
          message: geoErr instanceof Error ? geoErr.message : String(geoErr),
        })
      );
    }

    // If nothing found in India, return not_found WITHOUT calling Gemini
    if (!geocodeResults || geocodeResults.length === 0) {
      console.log(
        JSON.stringify({
          level: 'info',
          event: 'destination_not_found',
          query,
        })
      );
      return new Response(
        JSON.stringify({
          status: 'not_found',
          query,
          error: "We couldn't find that place, check the spelling",
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 6. Check if results span multiple states for the same name
    const ambiguity = checkAmbiguousStates(geocodeResults, query, selectedState);

    if (ambiguity.isAmbiguous) {
      console.log(
        JSON.stringify({
          level: 'info',
          event: 'destination_ambiguous',
          query,
          optionsCount: ambiguity.options.length,
        })
      );
      return new Response(
        JSON.stringify({
          status: 'ambiguous',
          options: ambiguity.options,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!ambiguity.bestMatch) {
      return new Response(
        JSON.stringify({
          status: 'not_found',
          query,
          error: "We couldn't find that place inside India, check the spelling",
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const bestMatch = ambiguity.bestMatch;
    const canonicalName = extractCanonicalName(bestMatch, query);
    const region = extractState(bestMatch); // Indian state, e.g. "Himachal Pradesh"
    const country = 'India';
    const cityLat = parseFloat(String(bestMatch.lat));
    const cityLng = parseFloat(String(bestMatch.lon ?? bestMatch.lng));

    // Validate city coordinates fall inside India's bounding box (lat 6-37.5, lng 68-98)
    if (!isWithinIndia(cityLat, cityLng)) {
      return new Response(
        JSON.stringify({
          status: 'not_found',
          query,
          error: 'Location coordinates fall outside India boundary.',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 7. Slug format: name + state, for example "manali-himachal-pradesh"
    const slug = buildSlug(canonicalName, region);

    console.log(
      JSON.stringify({
        level: 'info',
        event: 'geocoded_success',
        canonicalName,
        region,
        slug,
        lat: cityLat,
        lng: cityLng,
      })
    );

    // 8. Look up city in database
    const { data: existingCity } = await supabase
      .from('cities')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
    const TWO_MINUTES_MS = 2 * 60 * 1000;

    if (existingCity) {
      // Case A: City is ready and fresh (< 90 days old)
      if (existingCity.status === 'ready' && existingCity.last_refreshed_at) {
        const ageMs = Date.now() - new Date(existingCity.last_refreshed_at).getTime();
        if (ageMs < NINETY_DAYS_MS) {
          // Increment search count
          await supabase
            .from('cities')
            .update({ search_count: (existingCity.search_count || 0) + 1 })
            .eq('id', existingCity.id);

          console.log(
            JSON.stringify({
              level: 'info',
              event: 'cache_hit_ready',
              slug,
              cityId: existingCity.id,
              searchCount: (existingCity.search_count || 0) + 1,
            })
          );

          return new Response(
            JSON.stringify({
              status: 'ready',
              cityId: existingCity.id,
              slug: existingCity.slug,
              name: existingCity.name,
              cached: true,
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      // Case B: City is currently generating (< 2 minutes ago)
      if (existingCity.status === 'generating') {
        const startedMs =
          Date.now() -
          new Date(existingCity.generated_at || existingCity.created_at).getTime();

        if (startedMs < TWO_MINUTES_MS) {
          console.log(
            JSON.stringify({
              level: 'info',
              event: 'currently_generating',
              slug,
              cityId: existingCity.id,
              elapsedMs: startedMs,
            })
          );

          return new Response(
            JSON.stringify({
              status: 'generating',
              cityId: existingCity.id,
              slug: existingCity.slug,
              name: existingCity.name,
              estimated_seconds: 20,
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }
    }

    // 9. Rate limiting check (max 5 new generations per client IP per day)
    const today = new Date().toISOString().split('T')[0];
    const { data: rateRecord } = await supabase
      .from('generation_rate_limits')
      .select('count')
      .eq('ip_address', clientIp)
      .eq('generation_date', today)
      .maybeSingle();

    const currentDailyCount = rateRecord?.count ?? 0;
    if (currentDailyCount >= 5) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          event: 'rate_limited',
          clientIp,
          count: currentDailyCount,
        })
      );

      return new Response(
        JSON.stringify({
          status: 'rate_limited',
          message:
            'Daily generation quota exceeded. Maximum 5 destination generations per IP per day.',
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Increment rate limit count
    await supabase.from('generation_rate_limits').upsert(
      {
        ip_address: clientIp,
        generation_date: today,
        count: currentDailyCount + 1,
      },
      { onConflict: 'ip_address,generation_date' }
    );

    // 10. Upsert city status to 'generating'
    let cityId: string;
    const nowIso = new Date().toISOString();

    if (existingCity) {
      cityId = existingCity.id;
      await supabase
        .from('cities')
        .update({
          status: 'generating',
          generated_at: nowIso,
          error_message: null,
          lat: cityLat,
          lng: cityLng,
          region,
          country: 'India',
        })
        .eq('id', cityId);
    } else {
      const { data: newCity, error: insertErr } = await supabase
        .from('cities')
        .insert({
          slug,
          name: canonicalName,
          region,
          country: 'India',
          lat: cityLat,
          lng: cityLng,
          status: 'generating',
          source: 'ai',
          generated_at: nowIso,
          search_count: 1,
        })
        .select('id')
        .single();

      if (insertErr || !newCity) {
        throw new Error(`Failed to create city record: ${insertErr?.message}`);
      }
      cityId = newCity.id;
    }

    // 11. Call Gemini with Google Search Grounding for Indian Tourism
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    const geminiModel = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash';

    if (!geminiApiKey) {
      const errorMsg = 'GEMINI_API_KEY secret is not set in Supabase Edge Function environment.';
      await supabase
        .from('cities')
        .update({ status: 'failed', error_message: errorMsg })
        .eq('id', cityId);

      return new Response(
        JSON.stringify({ status: 'failed', error: errorMsg }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(
      JSON.stringify({
        level: 'info',
        event: 'calling_gemini',
        model: geminiModel,
        city: canonicalName,
        region,
      })
    );

    const promptText = `
You are an expert Indian tourism researcher. The destination is in India: ${canonicalName}, state of ${region}, India (Coordinates: latitude ${cityLat}, longitude ${cityLng}).
Search Google to find real, accurate, and up-to-date facts about this Indian destination and its top 15-25 tourist places.

Provide:
1. "best_time_to_visit": Short text describing the ideal season/months to visit (e.g. "October to March for pleasant sightseeing", "May to June for cool mountain weather").
2. "typical_daily_budget_hint": Realistic suggested daily tourist budget in INR (number only, e.g. 1500, 2500).
3. "places": Array of top 15-25 tourist places in and around ${canonicalName}.

For each place, research:
- "name": Exact official place name
- "category": Must be strictly one of: 'historical', 'nature', 'religious', 'food', 'shopping', 'adventure', 'museum'
- "lat": Accurate latitude (MUST be inside India bounding box lat 6-37.5, lng 68-98, and within 60 km of city centre: ${cityLat}, ${cityLng})
- "lng": Accurate longitude (MUST be inside India bounding box lat 6-37.5, lng 68-98, and within 60 km of city centre: ${cityLat}, ${cityLng})
- "description": Short factual description (1-2 sentences)
- "entry_fee": Entry ticket fee for Indian citizens in INR (0 if free, number only)
- "foreigner_fee": Entry ticket fee for foreign tourists in INR (number or null if free or same as Indian citizens)
- "avg_visit_mins": Typical visit duration in minutes (between 15 and 720 minutes)
- "open_time": Opening time in 24-hour "HH:mm" format as per Archaeological Survey of India (ASI) or state tourism listings (e.g. "06:00", "09:00")
- "close_time": Closing time in 24-hour "HH:mm" format as per ASI or state tourism listings (e.g. "17:30", "18:00")
- "closed_days": Array of integers where 0=Sunday, 1=Monday, 2=Tuesday, 3=Wednesday, 4=Thursday, 5=Friday, 6=Saturday (e.g. [5] if closed Fridays, [1] if closed Mondays, [] if open daily)
- "seasonal_note": Festival, monsoon, snow, permit notes (e.g. "Closed during monsoon in July-Aug", "Requires online permit", "Dasara festival in October", or null)
- "popularity": Integer from 1 to 5 (5 = most famous)
- "rating": Float from 1.0 to 5.0
- "confidence": Float from 0.0 to 1.0 (factual confidence)
- "is_unsure": Boolean (true if any detail is uncertain or unverified, false if confirmed)

CRITICAL INSTRUCTIONS:
- Say "unknown" or mark is_unsure: true rather than guessing or hallucinating facts.
- Return ONLY valid JSON object with keys: "best_time_to_visit", "typical_daily_budget_hint", "places".
`.trim();

    const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiApiKey}`;

    let geminiRawPlaces: unknown[] = [];
    let bestTimeToVisitText: string | null = null;
    let typicalBudgetHint: number | null = null;

    try {
      const geminiRes = await fetch(geminiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: promptText }],
            },
          ],
          tools: [
            {
              googleSearch: {},
            },
          ],
          generationConfig: {
            temperature: 0.2,
          },
        }),
        signal: AbortSignal.timeout(40000), // 40-second timeout
      });

      if (!geminiRes.ok) {
        const errBody = await geminiRes.text();
        throw new Error(`Gemini API error (HTTP ${geminiRes.status}): ${errBody.slice(0, 300)}`);
      }

      const geminiJson = await geminiRes.json();
      const rawText =
        geminiJson?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || '')
          .join('') || '';

      const cleanedJsonText = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/, '')
        .replace(/```\s*$/, '')
        .trim();

      // Parse JSON response (support either { places: [...] } or direct [...])
      let parsedPayload: Record<string, unknown> | unknown[] | null = null;
      try {
        parsedPayload = JSON.parse(cleanedJsonText);
      } catch {
        // Fallback: search for outermost object or array
        const objStart = cleanedJsonText.indexOf('{');
        const objEnd = cleanedJsonText.lastIndexOf('}');
        const arrStart = cleanedJsonText.indexOf('[');
        const arrEnd = cleanedJsonText.lastIndexOf(']');

        if (objStart !== -1 && objEnd > objStart) {
          parsedPayload = JSON.parse(cleanedJsonText.slice(objStart, objEnd + 1));
        } else if (arrStart !== -1 && arrEnd > arrStart) {
          parsedPayload = JSON.parse(cleanedJsonText.slice(arrStart, arrEnd + 1));
        }
      }

      if (parsedPayload && typeof parsedPayload === 'object') {
        if (Array.isArray(parsedPayload)) {
          geminiRawPlaces = parsedPayload;
        } else {
          const obj = parsedPayload as Record<string, unknown>;
          if (Array.isArray(obj.places)) {
            geminiRawPlaces = obj.places;
          }
          if (typeof obj.best_time_to_visit === 'string') {
            bestTimeToVisitText = obj.best_time_to_visit.trim();
          }
          if (typeof obj.typical_daily_budget_hint === 'number') {
            typicalBudgetHint = Math.round(obj.typical_daily_budget_hint);
          }
        }
      } else {
        throw new Error('Gemini response did not contain a valid JSON payload');
      }
    } catch (geminiErr) {
      const errorMsg =
        geminiErr instanceof Error ? geminiErr.message : String(geminiErr);
      console.error(
        JSON.stringify({
          level: 'error',
          event: 'gemini_call_failed',
          city: canonicalName,
          error: errorMsg,
        })
      );

      await supabase
        .from('cities')
        .update({ status: 'failed', error_message: errorMsg })
        .eq('id', cityId);

      return new Response(
        JSON.stringify({ status: 'failed', error: 'Destination generation failed during AI research.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 12. Validate and clean places (must fall inside India bounds and within 60 km)
    const { validPlaces, rejected } = validateAndCleanPlaces(
      geminiRawPlaces,
      cityLat,
      cityLng,
      60
    );

    console.log(
      JSON.stringify({
        level: 'info',
        event: 'validation_completed',
        validCount: validPlaces.length,
        rejectedCount: rejected.length,
        rejectedSamples: rejected.slice(0, 3),
      })
    );

    if (validPlaces.length < 5) {
      const errorMsg = `Insufficient valid tourist places discovered (${validPlaces.length} valid places, minimum 5 required).`;
      await supabase
        .from('cities')
        .update({ status: 'failed', error_message: errorMsg })
        .eq('id', cityId);

      return new Response(
        JSON.stringify({
          status: 'failed',
          error: errorMsg,
          validCount: validPlaces.length,
        }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 13. Delete existing places (if refreshing) & insert new places
    await supabase.from('places').delete().eq('city_id', cityId);

    const placesToInsert = validPlaces.map((p) => ({
      city_id: cityId,
      name: p.name,
      category: p.category,
      lat: p.lat,
      lng: p.lng,
      description: p.description,
      entry_fee: p.entry_fee,
      foreigner_fee: p.foreigner_fee,
      avg_visit_mins: p.avg_visit_mins,
      open_time: p.open_time,
      close_time: p.close_time,
      closed_days: p.closed_days,
      seasonal_note: p.seasonal_note,
      popularity: p.popularity,
      rating: p.rating,
      image_url: p.image_url,
      source: 'ai',
      confidence: p.confidence,
      needs_verification: p.needs_verification,
      report_count: 0,
    }));

    const { error: insertPlacesErr } = await supabase
      .from('places')
      .insert(placesToInsert);

    if (insertPlacesErr) {
      throw new Error(`Failed to insert places: ${insertPlacesErr.message}`);
    }

    // 14. Update city to 'ready'
    const finishIso = new Date().toISOString();
    await supabase
      .from('cities')
      .update({
        status: 'ready',
        best_time_to_visit: bestTimeToVisitText,
        typical_daily_budget_hint: typicalBudgetHint,
        generated_at: finishIso,
        last_refreshed_at: finishIso,
        error_message: null,
      })
      .eq('id', cityId);

    const elapsedMs = Date.now() - startTime;
    console.log(
      JSON.stringify({
        level: 'info',
        event: 'generation_success',
        slug,
        cityId,
        placesCount: validPlaces.length,
        elapsedMs,
      })
    );

    return new Response(
      JSON.stringify({
        status: 'ready',
        cityId,
        slug,
        name: canonicalName,
        placesCount: validPlaces.length,
        elapsedMs,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'unhandled_exception',
        error: errorMsg,
      })
    );

    return new Response(
      JSON.stringify({ status: 'error', error: 'Internal server error processing destination.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
