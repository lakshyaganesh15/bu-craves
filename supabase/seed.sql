-- =====================================================================
-- BU Craves — seed data. Run AFTER schema.sql. Safe to re-run.
-- All dishes are UNVERIFIED (verified = false) and have NO prices:
-- an admin edits them in /admin. There are NO fake reviews/ratings/users.
-- =====================================================================

insert into public.places (slug, name, type, description) values
  ('gobble-mess',        'Gobble Mess',        'mess',       'Campus mess.'),
  ('paid-mess',          'Paid Mess',          'mess',       'Campus mess.'),
  ('quench',             'Quench',             'food_point', 'Campus food point.'),
  ('southern',           'Southern',           'food_point', 'Campus food point.'),
  ('snapeatz',           'Snapeatz',           'food_point', 'Campus food point.'),
  ('house-of-chow',      'House of Chow',      'food_point', 'Campus food point.'),
  ('kathi',              'Kathi',              'food_point', 'Campus food point.'),
  ('b2b',                'B2B',                'food_point', 'Campus food point.'),
  ('grill',              'Grill',              'restaurant', 'Outside restaurant delivering to the campus gate.'),
  ('night-food',         'Night Food',         'restaurant', 'Outside restaurant delivering to the campus gate.'),
  ('red-bucket',         'Red Bucket',         'restaurant', 'Outside restaurant delivering to the campus gate.'),
  ('behrouz',            'Behrouz',            'restaurant', 'Outside restaurant delivering to the campus gate.'),
  ('thalaiva-kitchen',   'Thalaiva Kitchen',   'restaurant', 'Outside restaurant delivering to the campus gate.'),
  ('muradabadi-biryani', 'Muradabadi Biryani', 'restaurant', 'Outside restaurant delivering to the campus gate.'),
  ('biryani-blues',      'Biryani Blues',      'restaurant', 'Outside restaurant delivering to the campus gate.')
on conflict (slug) do nothing;

-- helper: (place slug, dish name, category, veg preference)
with d(place_slug, name, category, food_pref) as (values
  -- Messes
  ('gobble-mess', 'Dal',          'Dal',          'veg'),
  ('gobble-mess', 'Rice',         'Rice',         'veg'),
  ('gobble-mess', 'Roti',         'Roti',         'veg'),
  ('gobble-mess', 'Paneer Sabzi', 'Sabzi',        'veg'),
  ('gobble-mess', 'Thali',        'Thali',        'unspecified'),
  ('paid-mess',   'Thali',        'Thali',        'unspecified'),
  ('paid-mess',   'Paneer Sabzi', 'Sabzi',        'veg'),
  ('paid-mess',   'Dal',          'Dal',          'veg'),
  -- Food points
  ('quench',        'Sample item - edit me', 'Other',        'unspecified'),
  ('southern',      'Masala Dosa',           'South Indian', 'veg'),
  ('southern',      'Idli Sambar',           'South Indian', 'veg'),
  ('snapeatz',      'Sample item - edit me', 'Other',        'unspecified'),
  ('house-of-chow', 'Veg Noodles',           'Chinese',      'veg'),
  ('house-of-chow', 'Veg Manchurian',        'Chinese',      'veg'),
  ('kathi',         'Chicken Kathi Roll',    'Rolls',        'non_veg'),
  ('kathi',         'Paneer Kathi Roll',     'Rolls',        'veg'),
  ('b2b',           'Sample item - edit me', 'Other',        'unspecified'),
  -- Restaurants: one Biryani each (veg / non-veg not verified -> unspecified)
  ('grill',              'Biryani', 'Biryani', 'unspecified'),
  ('night-food',         'Biryani', 'Biryani', 'unspecified'),
  ('red-bucket',         'Biryani', 'Biryani', 'unspecified'),
  ('behrouz',            'Biryani', 'Biryani', 'unspecified'),
  ('thalaiva-kitchen',   'Biryani', 'Biryani', 'unspecified'),
  ('muradabadi-biryani', 'Biryani', 'Biryani', 'unspecified'),
  ('biryani-blues',      'Biryani', 'Biryani', 'unspecified')
)
insert into public.dishes (place_id, name, category, food_pref, verified, price_inr)
select p.id, d.name, d.category, d.food_pref, false, null
  from d join public.places p on p.slug = d.place_slug
on conflict (place_id, name) do nothing;
