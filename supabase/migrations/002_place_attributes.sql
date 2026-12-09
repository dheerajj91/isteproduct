-- =============================================================================
-- Mumbai Local: place attributes
-- -----------------------------------------------------------------------------
-- Adds seven optional details to places, used by the public site's filters
-- and tags (price, noise, open late, Wi-Fi, plugs, pet-friendly, step-free).
--
-- Every new column is nullable with no default: NULL means "not known yet".
-- An unknown answer never turns into false. Adding nullable columns without
-- a default only changes the table's metadata, so existing rows are kept
-- exactly as they are (their new columns read as NULL).
--
-- Access is unchanged: the table-level grants and Row Level Security policies
-- from 001_initial_schema.sql already cover new columns.
-- =============================================================================

-- Fixed lists of values, like content_status and alert_severity.
create type public.place_price_range as enum ('Free', 'Under ₹200', '₹200-500', '₹500+');
create type public.place_noise_level as enum ('quiet', 'buzzy', 'loud');

alter table public.places
  add column price_range     public.place_price_range,
  add column noise_level     public.place_noise_level,
  add column open_late_note  text
    constraint places_open_late_note_length
    check (open_late_note is null or char_length(btrim(open_late_note)) between 1 and 200),
  add column wifi            boolean,
  add column plugs           boolean,
  add column pet_friendly    boolean,
  add column step_free       boolean;

comment on column public.places.price_range    is 'Typical spend per person. NULL = not known.';
comment on column public.places.noise_level    is 'How loud it usually is. NULL = not known.';
comment on column public.places.open_late_note is 'Short note when the place is open late, e.g. "station within 5 min walk". NULL = not open late, or not known.';
comment on column public.places.wifi           is 'Has Wi-Fi. NULL = not known.';
comment on column public.places.plugs          is 'Has charging plugs. NULL = not known.';
comment on column public.places.pet_friendly   is 'Pets welcome. NULL = not known.';
comment on column public.places.step_free      is 'Step-free (wheelchair) access. NULL = not known.';
