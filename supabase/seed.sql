-- Travio seed data: Mysuru and nearby day trips (India-only, all amounts in INR)
-- Safe to run more than once: cities use ON CONFLICT (slug) DO NOTHING, places are guarded with NOT EXISTS.
-- All values come from the original seed file, written from model memory and NOT yet checked
-- against official sources, so source = 'ai' and needs_verification = true until you verify them.

BEGIN;

-- Harmless if these columns already exist; makes the seed work whichever migration was pushed.
ALTER TABLE cities ADD COLUMN IF NOT EXISTS best_time_to_visit text;
ALTER TABLE cities ADD COLUMN IF NOT EXISTS typical_daily_budget_hint numeric;
ALTER TABLE places ADD COLUMN IF NOT EXISTS foreigner_fee numeric;

INSERT INTO cities (
    id, slug, name, region, country, lat, lng, status, source,
    best_time_to_visit, typical_daily_budget_hint, generated_at, last_refreshed_at, search_count
) VALUES (
    gen_random_uuid(), 'mysuru-karnataka', 'Mysuru', 'Karnataka', 'India', 12.2958, 76.6394, 'ready', 'ai',
    'October to March for pleasant sightseeing and Dasara celebrations', 1500, now(), now(), 0
) ON CONFLICT (slug) DO NOTHING;

-- 1. Mysore Palace
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Mysore Palace', 'historical', 12.3051, 76.6552, 'The magnificent royal residence of the Wadiyar dynasty and an architectural icon of Indo-Saracenic grandeur.', 100, 1000, 120, '10:00', '17:30', '{}'::int[], 'Illumination on Sundays and public holidays from 19:00 to 19:45', 5, 4.8, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Mysore Palace');

-- 2. Jaganmohan Palace
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Jaganmohan Palace', 'museum', 12.3082, 76.6496, 'Historic royal palace transformed into Sri Jayachamarajendra Art Gallery, housing celebrated paintings by Raja Ravi Varma.', 50, 150, 75, '08:30', '17:30', '{}'::int[], NULL, 4, 4.3, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Jaganmohan Palace');

-- 3. Chamundi Hill
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Chamundi Hill', 'nature', 12.2753, 76.6703, 'Scenic hill rising 1,000 meters above sea level offering panoramic views of Mysuru city and fresh highland breezes.', 0, 0, 60, '06:00', '21:00', '{}'::int[], 'Peak rush during Chamundeshwari Vardhanti and Friday mornings', 5, 4.6, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Chamundi Hill');

-- 4. Sri Chamundeshwari Temple
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Sri Chamundeshwari Temple', 'religious', 12.2727, 76.6708, 'Ancient hilltop temple dedicated to Goddess Durga (Chamundeshwari), tutelary deity of Mysuru rulers with a 7-tier gopuram.', 0, 0, 60, '07:30', '21:00', '{}'::int[], 'Special darshan queues available; dress code enforced', 5, 4.7, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Sri Chamundeshwari Temple');

-- 5. Nandi Statue
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Nandi Statue', 'religious', 12.2789, 76.6669, 'Colossal 16-foot monolithic granite sculpture of Lord Shiva''s sacred bull, carved in 1659 on Chamundi Hill.', 0, 0, 30, '06:00', '20:00', '{}'::int[], NULL, 4, 4.5, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Nandi Statue');

-- 6. Devaraja Market
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Devaraja Market', 'shopping', 12.3116, 76.6515, 'Vibrant heritage bazaar brimming with aromatic spices, fresh flowers, silk sarees, and traditional Mysuru sandalwood oils.', 0, 0, 75, '07:00', '21:00', '{}'::int[], 'Best visited in the morning for fresh flowers, silk, and spices', 4, 4.4, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Devaraja Market');

-- 7. St. Philomenas Church
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'St. Philomena''s Church', 'historical', 12.3213, 76.6578, 'Towering Neo-Gothic Catholic cathedral inspired by Germany''s Cologne Cathedral with twin 175-foot spires and stained-glass windows.', 0, 0, 45, '05:00', '18:00', '{}'::int[], NULL, 4, 4.5, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'St. Philomena''s Church');

-- 8. Brindavan Gardens
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Brindavan Gardens', 'nature', 12.425, 76.5724, 'Sprawling terrace garden adjoining the Krishnaraja Sagar (KRS) dam featuring illuminated musical fountains at dusk.', 50, 100, 120, '06:00', '20:00', '{}'::int[], 'Musical fountain show starts after sunset around 18:30 to 19:30', 5, 4.3, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Brindavan Gardens');

-- 9. Mysore Zoo
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Mysore Zoo', 'nature', 12.3023, 76.6644, 'One of India''s oldest and best-kept zoological parks, founded in 1892, housing giraffes, tigers, elephants, and exotic avians.', 100, 300, 150, '08:30', '17:30', '{2}'::int[], 'Closed on Tuesdays. Electric battery vehicles available inside', 5, 4.6, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Mysore Zoo');

-- 10. Karanji Lake
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Karanji Lake', 'nature', 12.304, 76.674, 'Tranquil lake sanctuary featuring India''s largest walk-through aviary, butterfly park, boating, and scenic nature paths.', 50, 100, 90, '08:30', '17:30', '{2}'::int[], 'Closed on Tuesdays. Walk-through aviary and butterfly park', 4, 4.4, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Karanji Lake');

-- 11. Lalitha Mahal Palace
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Lalitha Mahal Palace', 'historical', 12.298, 76.69, 'Italian Renaissance-style shimmering white palace built in 1921 for the Viceroy of India, crowned with spherical domes.', 100, 100, 60, '10:00', '18:00', '{}'::int[], 'Heritage palace hotel; high tea served in the afternoon', 3, 4.2, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Lalitha Mahal Palace');

-- 12. Railway Museum
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Railway Museum', 'museum', 12.3168, 76.6437, 'Outdoor heritage rail yard displaying vintage steam locomotives, the royal coaches of Maharani of Mysore, and rail signals.', 50, 100, 60, '10:00', '17:30', '{1}'::int[], 'Closed on Mondays. Mini toy train ride for children', 4, 4.3, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Railway Museum');

-- 13. Folklore Museum (Jayalakshmi Vilas Mansion)
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Folklore Museum (Jayalakshmi Vilas Mansion)', 'museum', 12.3115, 76.6198, 'Rich ethnographical museum located inside the historic Jayalakshmi Vilas Mansion, preserving Karnataka''s rural art and puppetry.', 30, 50, 60, '10:00', '17:00', '{0}'::int[], 'Closed on Sundays and University holidays', 3, 4.1, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Folklore Museum (Jayalakshmi Vilas Mansion)');

-- 14. Tipu Sultans Summer Palace (Srirangapatna)
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Tipu Sultan''s Summer Palace (Srirangapatna)', 'historical', 12.4172, 76.6953, 'Also known as Daria Daulat Bagh, this teakwood summer palace is decorated with intricate floral motifs and battle frescoes.', 25, 300, 60, '09:00', '17:30', '{}'::int[], 'Day trip from Mysuru. ASI protected monument with intricate teakwood carvings', 4, 4.4, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Tipu Sultan''s Summer Palace (Srirangapatna)');

-- 15. Ranganathittu Bird Sanctuary
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Ranganathittu Bird Sanctuary', 'nature', 12.4244, 76.6568, 'Islets along the Kaveri River nesting thousands of migratory storks, pelicans, ibis, and basking marsh crocodiles.', 100, 500, 90, '09:00', '18:00', '{}'::int[], 'Day trip from Mysuru. Best migratory bird sighting between November and June; boating available', 5, 4.5, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Ranganathittu Bird Sanctuary');

-- 16. Gumbaz (Tipus Tomb)
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Gumbaz (Tipu''s Tomb)', 'historical', 12.4131, 76.7139, 'Imposing mausoleum holding the tombs of Tipu Sultan, Hyder Ali, and Fakhr-un-Nisa, set within manicured Lalbagh gardens.', 15, 200, 45, '08:00', '18:00', '{}'::int[], 'Day trip from Mysuru. Mausoleum of Tipu Sultan and Hyder Ali surrounded by Lalbagh garden', 4, 4.3, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Gumbaz (Tipu''s Tomb)');

-- 17. Melkote (Cheluvanarayana Swamy Temple)
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Melkote (Cheluvanarayana Swamy Temple)', 'religious', 12.6645, 76.6508, 'Ancient temple town renowned for the Cheluvanarayana Swamy Temple, hilltop Yoga Narasimha Temple, and sacred Kalyani pond.', 0, 0, 120, '07:30', '19:30', '{}'::int[], 'Day trip from Mysuru. Famous for Cheluvanarayana Swamy temple and Puliyogare prasadam', 4, 4.6, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Melkote (Cheluvanarayana Swamy Temple)');

-- 18. Somanathapura Temple
INSERT INTO places (city_id, name, category, lat, lng, description, entry_fee, foreigner_fee, avg_visit_mins, open_time, close_time, closed_days, seasonal_note, popularity, rating, image_url, source, confidence, needs_verification)
SELECT c.id, 'Somanathapura Temple', 'historical', 12.2761, 76.9048, 'UNESCO World Heritage site: 13th-century Prasanna Chennakeshava Hoysala temple carved with breathtaking soapstone relief sculptures.', 25, 300, 75, '08:30', '17:30', '{}'::int[], 'Day trip from Mysuru. UNESCO World Heritage Site with 13th-century Hoysala soapstone carvings', 4, 4.7, NULL, 'ai', 0.7, true
FROM cities c
WHERE c.slug = 'mysuru-karnataka'
  AND NOT EXISTS (SELECT 1 FROM places p WHERE p.city_id = c.id AND p.name = 'Somanathapura Temple');

COMMIT;

-- After you verify a place against an official source, mark it like this (example):
-- UPDATE places SET source = 'verified', confidence = 1.0, needs_verification = false
-- WHERE name = 'Mysore Palace';