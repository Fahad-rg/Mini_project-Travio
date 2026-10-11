-- Travio Backend Database Schema
-- Migration 001: Initial schema for cities, places, reports, and rate limiting

-- 1. Cities table
CREATE TABLE IF NOT EXISTS cities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    region TEXT,
    country TEXT NOT NULL DEFAULT 'India',
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('generating', 'ready', 'failed')),
    source TEXT NOT NULL CHECK (source IN ('verified', 'ai')),
    best_time_to_visit TEXT,
    typical_daily_budget_hint NUMERIC,
    generated_at TIMESTAMPTZ,
    last_refreshed_at TIMESTAMPTZ,
    search_count INT NOT NULL DEFAULT 0,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Places table
CREATE TABLE IF NOT EXISTS places (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id UUID NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN (
        'historical',
        'nature',
        'religious',
        'food',
        'shopping',
        'adventure',
        'museum'
    )),
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    description TEXT,
    entry_fee NUMERIC NOT NULL DEFAULT 0 CHECK (entry_fee >= 0),
    foreigner_fee NUMERIC CHECK (foreigner_fee >= 0),
    avg_visit_mins INT NOT NULL DEFAULT 60 CHECK (avg_visit_mins >= 10 AND avg_visit_mins <= 1440),
    open_time TEXT DEFAULT '09:00',
    close_time TEXT DEFAULT '18:00',
    closed_days INT[] DEFAULT '{}',
    seasonal_note TEXT,
    popularity INT DEFAULT 3 CHECK (popularity BETWEEN 1 AND 5),
    rating NUMERIC DEFAULT 4.0 CHECK (rating >= 1.0 AND rating <= 5.0),
    image_url TEXT,
    source TEXT NOT NULL CHECK (source IN ('verified', 'ai')),
    confidence NUMERIC DEFAULT 1.0 CHECK (confidence >= 0.0 AND confidence <= 1.0),
    needs_verification BOOLEAN NOT NULL DEFAULT false,
    report_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Place Reports table (crowdsourced data verification)
CREATE TABLE IF NOT EXISTS place_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    place_id UUID NOT NULL REFERENCES places(id) ON DELETE CASCADE,
    field TEXT NOT NULL,
    note TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Rate Limiting table for IP-based generation quotas
CREATE TABLE IF NOT EXISTS generation_rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_address TEXT NOT NULL,
    generation_date DATE NOT NULL DEFAULT CURRENT_DATE,
    count INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_ip_generation_date UNIQUE (ip_address, generation_date)
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_cities_slug ON cities(slug);
CREATE INDEX IF NOT EXISTS idx_cities_status ON cities(status);
CREATE INDEX IF NOT EXISTS idx_places_city_id ON places(city_id);
CREATE INDEX IF NOT EXISTS idx_places_category ON places(category);
CREATE INDEX IF NOT EXISTS idx_place_reports_place_id ON place_reports(place_id);
CREATE INDEX IF NOT EXISTS idx_rate_limits_lookup ON generation_rate_limits(ip_address, generation_date);

-- Row Level Security (RLS) Configuration
ALTER TABLE cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE places ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE generation_rate_limits ENABLE ROW LEVEL SECURITY;

-- Cities: Anyone (anon & authenticated) can SELECT
CREATE POLICY "Public read-only access to cities"
    ON cities FOR SELECT
    TO anon, authenticated
    USING (true);

-- Places: Anyone (anon & authenticated) can SELECT
CREATE POLICY "Public read-only access to places"
    ON places FOR SELECT
    TO anon, authenticated
    USING (true);

-- Place Reports: Anyone can INSERT, but only service_role reads reports
CREATE POLICY "Anyone can submit a place report"
    ON place_reports FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

-- No public INSERT, UPDATE, or DELETE on cities or places.
-- The Supabase Edge Function uses the service_role key, which bypasses RLS by default.
