// Supabase Edge Function: plan-from-text
// Plans an itinerary for a destination from a natural language user prompt.
// Uses Gemini with strict response schema to select ONLY from available database place IDs.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { corsHeaders } from '../_shared/cors.ts';
import { validateAndCleanAiPlan } from '../_shared/utils.ts';

interface RequestBody {
  userText?: unknown;
  preferences?: {
    city?: string;
    cityId?: string;
    budget?: number;
    days?: number;
    interests?: string[];
    travelMode?: string;
    dayStart?: string;
    dayEnd?: string;
    foodPerDay?: number;
  };
  cityId?: unknown;
}

Deno.serve(async (req: Request): Promise<Response> => {
  // 1. Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // 2. Validate HTTP method
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ status: 'error', error: 'Method not allowed. Use POST.' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    // 3. Parse and validate body
    let body: RequestBody;
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ status: 'error', error: 'Invalid JSON request body.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userText = typeof body.userText === 'string' ? body.userText.trim() : '';
    if (userText.length < 2 || userText.length > 500) {
      return new Response(
        JSON.stringify({
          status: 'error',
          error: 'Please describe your trip idea in 2 to 500 characters.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const cityId = typeof body.cityId === 'string' ? body.cityId.trim() : '';
    const prefs = body.preferences || {};
    const days = typeof prefs.days === 'number' && prefs.days >= 1 ? Math.min(7, prefs.days) : 1;

    // 4. Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 5. Load places for this city from database
    let placesQuery = supabase.from('places').select('*');

    if (cityId) {
      // Query by city_id directly, or by city slug
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cityId);
      if (isUuid) {
        placesQuery = placesQuery.eq('city_id', cityId);
      } else {
        // Find city by slug or ID
        const { data: cityRecord } = await supabase
          .from('cities')
          .select('id')
          .or(`slug.eq.${cityId},id.eq.${cityId}`)
          .maybeSingle();

        if (cityRecord?.id) {
          placesQuery = placesQuery.eq('city_id', cityRecord.id);
        } else if (prefs.city) {
          // Fallback: match by city name
          placesQuery = placesQuery.ilike('name', `%${prefs.city}%`);
        }
      }
    } else if (prefs.city) {
      const { data: cityRecord } = await supabase
        .from('cities')
        .select('id')
        .ilike('name', prefs.city)
        .maybeSingle();

      if (cityRecord?.id) {
        placesQuery = placesQuery.eq('city_id', cityRecord.id);
      }
    }

    const { data: dbPlaces, error: placesErr } = await placesQuery.limit(35);

    if (placesErr || !dbPlaces || dbPlaces.length === 0) {
      return new Response(
        JSON.stringify({
          status: 'error',
          error: 'No places found in the database for this destination.',
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const validPlaceIds = new Set<string>(dbPlaces.map((p) => String(p.id)));

    // Compact representation for LLM context
    const compactPlaces = dbPlaces.map((p) => ({
      placeId: p.id,
      name: p.name,
      category: p.category,
      entry_fee: p.entry_fee,
      avg_visit_mins: p.avg_visit_mins,
      open_time: p.open_time,
      close_time: p.close_time,
      popularity: p.popularity,
      rating: p.rating,
      lat: p.lat,
      lng: p.lng,
    }));

    // 6. Call Gemini
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    const geminiModel = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash';

    if (!geminiApiKey) {
      return new Response(
        JSON.stringify({
          status: 'error',
          error: 'GEMINI_API_KEY secret is not configured on server.',
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const promptText = `
You are an expert tour guide and trip planner in India.
The user wants a customized plan based on this prompt: "${userText}"
Destination: ${prefs.city ?? 'Selected Destination'}

User constraints:
- Duration: ${days} day(s)
- Budget: ₹${prefs.budget ?? 3000} INR
- Travel Mode: ${prefs.travelMode ?? 'auto'}
- Preferred Interests: ${(prefs.interests ?? []).join(', ') || 'all'}
- Day Hours: ${prefs.dayStart ?? '09:00'} to ${prefs.dayEnd ?? '19:00'}

Available Tourist Places (YOU MUST ONLY SELECT FROM THESE EXACT PLACE IDs):
${JSON.stringify(compactPlaces, null, 2)}

INSTRUCTIONS:
1. Select 2 to 4 places per day that best match the user's sentence and travel interests.
2. Order stops logically by geographic proximity and daily opening hours.
3. For each stop, provide a short, friendly 1-sentence "reason" explaining why this fits their prompt.
4. Provide a creative "title" and a brief 1-2 sentence "notes" summary with practical advice.
5. STRICT RULE: You MUST ONLY use the exact "placeId" values provided above. Do NOT invent new places or IDs.
`.trim();

    const responseSchema = {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        stops: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              placeId: { type: 'STRING' },
              day: { type: 'INTEGER' },
              reason: { type: 'STRING' },
            },
            required: ['placeId', 'day', 'reason'],
          },
        },
        notes: { type: 'STRING' },
      },
      required: ['title', 'stops'],
    };

    const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiApiKey}`;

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
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema,
          temperature: 0.3,
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error('Gemini API call failed:', errText);
      return new Response(
        JSON.stringify({ status: 'error', error: 'Gemini service was unable to generate plan.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const geminiJson = await geminiRes.json();
    const candidateText =
      geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!candidateText) {
      return new Response(
        JSON.stringify({ status: 'error', error: 'Empty plan generated from Gemini.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let parsedPlan: unknown;
    try {
      parsedPlan = JSON.parse(candidateText);
    } catch {
      return new Response(
        JSON.stringify({ status: 'error', error: 'Failed to parse AI plan JSON.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 7. Validate and clean server-side
    const cleanResult = validateAndCleanAiPlan(parsedPlan, validPlaceIds, days);
    if (!cleanResult.valid || !cleanResult.plan) {
      return new Response(
        JSON.stringify({ status: 'error', error: cleanResult.error ?? 'Invalid AI plan.' }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 8. Return successfully
    return new Response(
      JSON.stringify({
        status: 'success',
        plan: cleanResult.plan,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('Unexpected error in plan-from-text:', errorMsg);
    return new Response(
      JSON.stringify({ status: 'error', error: 'An unexpected internal error occurred.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
