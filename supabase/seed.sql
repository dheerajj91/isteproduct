-- =============================================================================
-- Mumbai Local: seed data
-- -----------------------------------------------------------------------------
-- Reference data only: the eight approved Mumbai Local areas, in the order and
-- with the copy used by the prototype map (reference/Mumbai_Local_homepage_v10.html).
-- Also the v29 place and event categories. No places, events, stories or
-- other content are seeded.
--
-- Safe to re-run: existing areas are matched on slug and updated.
-- =============================================================================

insert into public.areas (name, slug, description, display_order) values
  ('Colaba',            'colaba',          'Causeway bargains, Gateway of India at sunrise and chai at a corner Irani cafe.', 1),
  ('Fort / Kala Ghoda', 'fort-kala-ghoda', 'Galleries, bookshops and Victorian Gothic walks. The Kala Ghoda Arts Festival takes over each February.', 2),
  ('Bandra',            'bandra',          'Bandstand, Carter Road, street art and a cafe on every lane. Where Gen Z Bombay hangs out.', 3),
  ('Juhu',              'juhu',            'Beach walks, pav bhaji stalls and cricket on the sand. Best at sunset, kulfi in hand.', 4),
  ('Andheri',           'andheri',         'Studios, Versova''s fishing village and Lokhandwala shopping. Also where most flights land.', 5),
  ('Dadar',             'dadar',           'A busy rail junction with a flower market and Shivaji Park nearby. Mumbai at full speed.', 6),
  ('Lower Parel',       'lower-parel',     'Old mill compounds turned cafes, offices and late nights. Industrial bones, new energy.', 7),
  ('Powai',             'powai',           'Lakeside walks, IIT Bombay and cafes with a water view. Calmer than the coast.', 8)
on conflict (slug) do update set
  name          = excluded.name,
  description   = excluded.description,
  display_order = excluded.display_order;

-- -----------------------------------------------------------------------------
-- Categories used by the v29 website (place and event filters).
-- Display texts (taglines, card labels) live in src/content/categories.ts.
-- Insert-only: existing categories (matched on slug) are left untouched, so
-- names an editor has changed in the CMS are never overwritten.
-- Stories and alerts use topics (005_v29_content_fields.sql), not categories.
-- -----------------------------------------------------------------------------
insert into public.categories (name, slug, category_type) values
  ('Cafes',               'cafes',             'place'),
  ('Restaurants',         'restaurants',       'place'),
  ('Study spaces',        'study-spaces',      'place'),
  ('Date spots',          'date-spots',        'place'),
  ('Gaming spaces',       'gaming-spaces',     'place'),
  ('Pet-friendly places', 'pet-friendly',      'place'),
  ('Hidden gems',         'hidden-gems',       'place'),
  ('Concerts',            'concerts',          'event'),
  ('Hackathons',          'hackathons',        'event'),
  ('College events',      'college-events',    'event'),
  ('Workshops',           'workshops',         'event'),
  ('Exhibitions',         'exhibitions',       'event'),
  ('Stand-up',            'stand-up',          'event'),
  ('Performances',        'performances',      'event'),
  ('Community meetups',   'community-meetups', 'event')
on conflict (slug) do nothing;
