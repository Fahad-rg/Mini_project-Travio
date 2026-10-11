-- Travio Verified Places Seed Data
-- Generated from data/places.json

BEGIN;

-- City: Mysuru
INSERT INTO cities (
    id, slug, name, region, country, lat, lng, currency, status, source, generated_at, last_refreshed_at, search_count
) VALUES (
    gen_random_uuid(),
    'mysuru-in',
    'Mysuru',
    'Karnataka',
    'India',
    12.2958,
    76.6394,
    'INR',
    'ready',
    'verified',
    now(),
    now(),
    100
) ON CONFLICT (slug) DO UPDATE SET
    status = 'ready',
    source = 'verified',
    last_refreshed_at = now();

-- Places for Mysuru (13 places)
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'Mysore Palace',
    'historical',
    12.3051,
    76.6552,
    'The magnificent royal residence of the Wadiyar dynasty and an architectural icon of Indo-Saracenic grandeur.',
    100,
    120,
    '10:00',
    '17:30',
    '{}',
    5,
    4.8,
'https://images.unsplash.com/photo-1600100397608-f010f443a6d7?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    false
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'Jaganmohan Palace',
    'museum',
    12.3082,
    76.6496,
    'Historic royal palace transformed into Sri Jayachamarajendra Art Gallery, housing celebrated paintings by Raja Ravi Varma.',
    50,
    75,
    '08:30',
    '17:30',
    '{}',
    4,
    4.3,
'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'Chamundi Hill',
    'nature',
    12.2753,
    76.6703,
    'Scenic hill rising 1,000 meters above sea level offering panoramic views of Mysuru city and fresh highland breezes.',
    0,
    60,
    '06:00',
    '21:00',
    '{}',
    5,
    4.6,
'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    false
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'Sri Chamundeshwari Temple',
    'religious',
    12.2727,
    76.6708,
    'Ancient hilltop temple dedicated to Goddess Durga (Chamundeshwari), tutelary deity of Mysuru rulers with a 7-tier gopuram.',
    0,
    60,
    '07:30',
    '21:00',
    '{}',
    5,
    4.7,
'https://images.unsplash.com/photo-1621682372775-533449e550ed?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'Nandi Statue',
    'religious',
    12.2789,
    76.6669,
    'Colossal 16-foot monolithic granite sculpture of Lord Shiva''s sacred bull, carved in 1659 on Chamundi Hill.',
    0,
    30,
    '06:00',
    '20:00',
    '{}',
    4,
    4.5,
'https://images.unsplash.com/photo-1599818816933-66236b288ff1?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    false
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'Devaraja Market',
    'shopping',
    12.3116,
    76.6515,
    'Vibrant heritage bazaar brimming with aromatic spices, fresh flowers, silk sarees, and traditional Mysuru sandalwood oils.',
    0,
    75,
    '07:00',
    '21:00',
    '{}',
    4,
    4.4,
'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    false
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'St. Philomena''s Church',
    'historical',
    12.3213,
    76.6578,
    'Towering Neo-Gothic Catholic cathedral inspired by Germany''s Cologne Cathedral with twin 175-foot spires and stained-glass windows.',
    0,
    45,
    '05:00',
    '18:00',
    '{}',
    4,
    4.5,
'https://images.unsplash.com/photo-1548625361-195fd01a61c5?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    false
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'Brindavan Gardens',
    'nature',
    12.425,
    76.5724,
    'Sprawling terrace garden adjoining the Krishnaraja Sagar (KRS) dam featuring illuminated musical fountains at dusk.',
    50,
    120,
    '06:00',
    '20:00',
    '{}',
    5,
    4.3,
'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'Mysore Zoo',
    'nature',
    12.3023,
    76.6644,
    'One of India''s oldest and best-kept zoological parks, founded in 1892, housing giraffes, tigers, elephants, and exotic avians.',
    100,
    150,
    '08:30',
    '17:30',
    '{}',
    5,
    4.6,
'https://images.unsplash.com/photo-1534567153574-2b12153a87f0?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'Karanji Lake',
    'nature',
    12.304,
    76.674,
    'Tranquil lake sanctuary featuring India''s largest walk-through aviary, butterfly park, boating, and scenic nature paths.',
    50,
    90,
    '08:30',
    '17:30',
    '{}',
    4,
    4.4,
'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'Lalitha Mahal Palace',
    'historical',
    12.298,
    76.69,
    'Italian Renaissance-style shimmering white palace built in 1921 for the Viceroy of India, crowned with spherical domes.',
    100,
    60,
    '10:00',
    '18:00',
    '{}',
    3,
    4.2,
'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'Railway Museum',
    'museum',
    12.3168,
    76.6437,
    'Outdoor heritage rail yard displaying vintage steam locomotives, the royal coaches of Maharani of Mysore, and rail signals.',
    50,
    60,
    '10:00',
    '17:30',
    '{}',
    4,
    4.3,
'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'mysuru-in'),
    'Folklore Museum (Jayalakshmi Vilas Mansion)',
    'museum',
    12.3115,
    76.6198,
    'Rich ethnographical museum located inside the historic Jayalakshmi Vilas Mansion, preserving Karnataka''s rural art and puppetry.',
    30,
    60,
    '10:00',
    '17:00',
    '{}',
    3,
    4.1,
'https://images.unsplash.com/photo-1565008447742-97f6f38c985c?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);

-- City: Srirangapatna
INSERT INTO cities (
    id, slug, name, region, country, lat, lng, currency, status, source, generated_at, last_refreshed_at, search_count
) VALUES (
    gen_random_uuid(),
    'srirangapatna-in',
    'Srirangapatna',
    'Karnataka',
    'India',
    12.4224,
    76.6934,
    'INR',
    'ready',
    'verified',
    now(),
    now(),
    100
) ON CONFLICT (slug) DO UPDATE SET
    status = 'ready',
    source = 'verified',
    last_refreshed_at = now();

-- Places for Srirangapatna (3 places)
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'srirangapatna-in'),
    'Tipu Sultan''s Summer Palace (Srirangapatna)',
    'historical',
    12.4172,
    76.6953,
    'Also known as Daria Daulat Bagh, this teakwood summer palace is decorated with intricate floral motifs and battle frescoes.',
    25,
    60,
    '09:00',
    '17:30',
    '{}',
    4,
    4.4,
'https://images.unsplash.com/photo-1599818816933-66236b288ff1?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'srirangapatna-in'),
    'Ranganathittu Bird Sanctuary',
    'nature',
    12.4244,
    76.6568,
    'Islets along the Kaveri River nesting thousands of migratory storks, pelicans, ibis, and basking marsh crocodiles.',
    100,
    90,
    '09:00',
    '18:00',
    '{}',
    5,
    4.5,
'https://images.unsplash.com/photo-1444464666168-49d633b86797?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'srirangapatna-in'),
    'Gumbaz (Tipu''s Tomb)',
    'historical',
    12.4131,
    76.7139,
    'Imposing mausoleum holding the tombs of Tipu Sultan, Hyder Ali, and Fakhr-un-Nisa, set within manicured Lalbagh gardens.',
    15,
    45,
    '08:00',
    '18:00',
    '{}',
    4,
    4.3,
'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);

-- City: Melkote
INSERT INTO cities (
    id, slug, name, region, country, lat, lng, currency, status, source, generated_at, last_refreshed_at, search_count
) VALUES (
    gen_random_uuid(),
    'melkote-in',
    'Melkote',
    'Karnataka',
    'India',
    12.6644,
    76.6534,
    'INR',
    'ready',
    'verified',
    now(),
    now(),
    100
) ON CONFLICT (slug) DO UPDATE SET
    status = 'ready',
    source = 'verified',
    last_refreshed_at = now();

-- Places for Melkote (1 places)
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'melkote-in'),
    'Melkote',
    'religious',
    12.6645,
    76.6508,
    'Ancient temple town renowned for the Cheluvanarayana Swamy Temple, hilltop Yoga Narasimha Temple, and sacred Kalyani pond.',
    0,
    120,
    '07:30',
    '19:30',
    '{}',
    4,
    4.6,
'https://images.unsplash.com/photo-1545232979-8bf68ee9b1af?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);

-- City: Somanathapura
INSERT INTO cities (
    id, slug, name, region, country, lat, lng, currency, status, source, generated_at, last_refreshed_at, search_count
) VALUES (
    gen_random_uuid(),
    'somanathapura-in',
    'Somanathapura',
    'Karnataka',
    'India',
    12.2748,
    76.9029,
    'INR',
    'ready',
    'verified',
    now(),
    now(),
    100
) ON CONFLICT (slug) DO UPDATE SET
    status = 'ready',
    source = 'verified',
    last_refreshed_at = now();

-- Places for Somanathapura (1 places)
INSERT INTO places (
    city_id, name, category, lat, lng, description, entry_fee, avg_visit_mins, open_time, close_time, closed_days, popularity, rating, image_url, source, confidence, needs_verification
) VALUES (
    (SELECT id FROM cities WHERE slug = 'somanathapura-in'),
    'Somanathapura Temple',
    'historical',
    12.2761,
    76.9048,
    'UNESCO World Heritage site: 13th-century Prasanna Chennakeshava Hoysala temple carved with breathtaking soapstone relief sculptures.',
    25,
    75,
    '08:30',
    '17:30',
    '{}',
    4,
    4.7,
'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80',
    'verified',
    1.0,
    true
);

COMMIT;
