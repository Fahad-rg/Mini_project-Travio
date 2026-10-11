-- Migration 002: India-Only Schema Updates
-- Applies India-specific constraints:
-- 1. Remove currency column from cities table (all prices are INR)
-- 2. Add best_time_to_visit and typical_daily_budget_hint to cities
-- 3. Add foreigner_fee to places
-- 4. Enforce country default to 'India'

ALTER TABLE cities DROP COLUMN IF EXISTS currency;

ALTER TABLE cities ADD COLUMN IF NOT EXISTS best_time_to_visit TEXT;
ALTER TABLE cities ADD COLUMN IF NOT EXISTS typical_daily_budget_hint NUMERIC;

ALTER TABLE places ADD COLUMN IF NOT EXISTS foreigner_fee NUMERIC CHECK (foreigner_fee >= 0);

ALTER TABLE cities ALTER COLUMN country SET DEFAULT 'India';
