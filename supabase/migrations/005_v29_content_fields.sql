-- =============================================================================
-- Mumbai Local: fields the v29 website needs
-- -----------------------------------------------------------------------------
-- ADDITIVE ONLY. No table, column or row is dropped or rewritten. Existing rows
-- keep their data; every new column is optional (NULL) or has a safe default.
-- The single relaxed rule: enquiries.phone becomes optional (the v29 form asks
-- for it as optional). Its format check still applies when a phone is given.
--
--   1. topics            new table: reusable topics for stories and alerts
--                        (distinct from place/event categories)
--   2. places            google_maps_url, body
--   3. events            venue_name, address, google_maps_url, body
--   4. stories, alerts   topic_id
--   5. enquiries         "suggest a place/event" fields + an editorial status
--
-- Product rule: visitors never create listings. A suggestion is stored as an
-- enquiry; the admin reviews it and alone decides whether to create content.
-- Nothing here gives anon or authenticated users new write access, except
-- that the admin may change an enquiry's status.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Topics
-- -----------------------------------------------------------------------------
create table public.topics (
  id             uuid primary key default gen_random_uuid(),
  name           text not null check (char_length(btrim(name)) between 1 and 60),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_order  integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
comment on table public.topics is
  'Reusable editorial topics for stories and alerts (e.g. city-disruptions). Not the same as categories.';

create index topics_display_order_idx on public.topics (display_order);

create trigger set_updated_at before update on public.topics
  for each row execute function private.set_updated_at();

-- New tables receive Supabase's default grants; remove them and grant back
-- only what is used (same model as 001_initial_schema.sql).
revoke all on public.topics from anon, authenticated;
grant select on public.topics to anon, authenticated;
grant insert, update, delete on public.topics to authenticated;

alter table public.topics enable row level security;

create policy "Anyone can read topics"
  on public.topics for select to anon, authenticated
  using (true);

create policy "Admin can insert topics"
  on public.topics for insert to authenticated
  with check ((select private.is_admin()));

create policy "Admin can update topics"
  on public.topics for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admin can delete topics"
  on public.topics for delete to authenticated
  using ((select private.is_admin()));

-- The five topics the v29 News page filters by. Kept if they already exist.
insert into public.topics (name, slug, display_order) values
  ('Local news',            'local-news',            1),
  ('New openings',          'new-openings',          2),
  ('Community stories',     'community-stories',     3),
  ('Cultural developments', 'cultural-developments', 4),
  ('City disruptions',      'city-disruptions',      5)
on conflict (slug) do nothing;


-- -----------------------------------------------------------------------------
-- 2. Places: Google Maps link and long text
-- -----------------------------------------------------------------------------
-- google_maps_url: the "Get directions" link. The API accepts Google Maps
-- links only (same rule as src/lib/directions.ts); the database guarantees
-- https and a sane length. `address` stays the human-readable address.
alter table public.places
  add column google_maps_url text
    constraint places_google_maps_url_format
    check (google_maps_url is null or (google_maps_url ~ '^https://' and char_length(google_maps_url) <= 2048)),
  add column body text
    constraint places_body_length
    check (body is null or char_length(body) <= 10000);

comment on column public.places.google_maps_url is 'Google Maps link for "Get directions". https only.';
comment on column public.places.body is 'Long description for the place page. description is the one-line summary.';


-- -----------------------------------------------------------------------------
-- 3. Events: free-text venue, address, map link, long text
-- -----------------------------------------------------------------------------
-- venue_name, not "venue": the API already returns `venue` for the linked
-- place (venue_id), which is kept.
alter table public.events
  add column venue_name text
    constraint events_venue_name_length
    check (venue_name is null or char_length(btrim(venue_name)) between 1 and 160),
  add column address text
    constraint events_address_length
    check (address is null or char_length(address) <= 300),
  add column google_maps_url text
    constraint events_google_maps_url_format
    check (google_maps_url is null or (google_maps_url ~ '^https://' and char_length(google_maps_url) <= 2048)),
  add column body text
    constraint events_body_length
    check (body is null or char_length(body) <= 10000);

comment on column public.events.venue_name is 'Free-text venue, e.g. "NCPA Experimental Theatre". Separate from venue_id.';


-- -----------------------------------------------------------------------------
-- 4. Stories and alerts: one topic each
-- -----------------------------------------------------------------------------
-- on delete restrict: a topic still in use cannot be deleted (like areas).
alter table public.stories
  add column topic_id uuid references public.topics (id) on delete restrict;
alter table public.alerts
  add column topic_id uuid references public.topics (id) on delete restrict;

create index stories_topic_id_idx on public.stories (topic_id);
create index alerts_topic_id_idx  on public.alerts (topic_id);


-- -----------------------------------------------------------------------------
-- 5. Enquiries: suggestions for the editors
-- -----------------------------------------------------------------------------
create type public.enquiry_type   as enum ('place', 'event', 'news', 'other');
create type public.enquiry_status as enum ('new', 'in_review', 'closed');

-- Every element must be an http(s) link. Immutable, so usable in a CHECK.
create function private.all_http_links(links text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(bool_and(l ~* '^https?://[^\s]+$' and char_length(l) <= 2048), true)
  from unnest(links) as l
$$;
revoke all on function private.all_http_links(text[]) from public;
grant execute on function private.all_http_links(text[]) to anon, authenticated, service_role;

alter table public.enquiries
  add column enquiry_type public.enquiry_type not null default 'other',
  add column subject      text
    constraint enquiries_subject_length
    check (subject is null or char_length(btrim(subject)) between 1 and 160),
  add column message      text
    constraint enquiries_message_length
    check (message is null or char_length(message) <= 2000),
  add column links        text[] not null default '{}'
    constraint enquiries_links_valid
    check (cardinality(links) <= 3 and private.all_http_links(links)),
  add column area_id      uuid references public.areas (id) on delete set null,
  add column event_date   date,
  add column event_time   time,
  add column status       public.enquiry_status not null default 'new',
  add column updated_at   timestamptz not null default now();

-- Phone is optional in the v29 form. The existing format check still runs
-- whenever a phone number is given (a CHECK passes on NULL).
alter table public.enquiries alter column phone drop not null;

create index enquiries_status_created_idx on public.enquiries (status, created_at desc);
create index enquiries_area_id_idx        on public.enquiries (area_id);

create trigger set_updated_at before update on public.enquiries
  for each row execute function private.set_updated_at();

-- The admin may move an enquiry through new → in_review → closed. Only the
-- status column is writable; the visitor's own words can never be edited.
grant update (status) on public.enquiries to authenticated;

create policy "Admin can update enquiry status"
  on public.enquiries for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

notify pgrst, 'reload schema';
