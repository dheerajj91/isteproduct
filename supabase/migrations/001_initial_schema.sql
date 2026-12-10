-- =============================================================================
-- Mumbai Local: initial schema
-- -----------------------------------------------------------------------------
-- Tables, constraints, indexes, triggers, grants, Row Level Security and image
-- storage for the Mumbai Local content platform. See docs/database.md.
--
-- Access model
--   Visitors (anon)  : read published content only. No accounts, no writes.
--   Client admin     : the single authorised account (a row in public.profiles).
--                      Manages all content and images, reads enquiries.
--   Other auth users : treated exactly like visitors. Public sign-up must be
--                      disabled in Auth settings, so none should exist.
--   service_role     : server-side only (Next.js route handlers). Bypasses RLS.
--                      The only role allowed to insert enquiries.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Private schema for helper functions (not exposed through the Data API)
-- -----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
-- RLS policies are evaluated as the calling role, which must resolve helpers.
grant usage on schema private to anon, authenticated, service_role;


-- -----------------------------------------------------------------------------
-- 1. Enumerated types
-- -----------------------------------------------------------------------------
create type public.content_status as enum ('draft', 'published', 'archived');
create type public.category_type  as enum ('place', 'event');
create type public.alert_severity as enum ('info', 'warning', 'critical');


-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------
-- Slug format used on every slug column: lowercase letters, digits and single
-- hyphens, e.g. "fort-kala-ghoda".

-- 2.1 profiles: the one authorised client admin --------------------------------
-- A row here is what makes an auth user the admin. The "singleton" column is
-- unique and always true, so the table can never hold more than one row.
-- Rows are created only from the server (SQL editor or service role).
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null check (char_length(btrim(display_name)) between 1 and 80),
  singleton     boolean not null default true unique check (singleton),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table public.profiles is
  'The single authorised client admin. At most one row (enforced by "singleton").';

-- 2.2 areas: the fixed set of Mumbai Local neighbourhoods ----------------------
create table public.areas (
  id             uuid primary key default gen_random_uuid(),
  name           text not null check (char_length(btrim(name)) between 1 and 80),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description    text,
  image_path     text,
  display_order  integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
comment on column public.areas.image_path is 'Object path inside the "media" storage bucket, not a URL.';

-- 2.3 categories ---------------------------------------------------------------
create table public.categories (
  id             uuid primary key default gen_random_uuid(),
  name           text not null check (char_length(btrim(name)) between 1 and 60),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_type  public.category_type not null,
  created_at     timestamptz not null default now(),
  -- Target of the composite foreign keys on the junction tables, which only
  -- accept categories of the matching type.
  unique (id, category_type)
);

-- 2.4 places -------------------------------------------------------------------
create table public.places (
  id           uuid primary key default gen_random_uuid(),
  area_id      uuid not null references public.areas (id) on delete restrict,
  name         text not null check (char_length(btrim(name)) between 1 and 160),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description  text,
  address      text,
  image_path   text,
  status       public.content_status not null default 'draft',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- 2.5 place_categories ---------------------------------------------------------
create table public.place_categories (
  place_id       uuid not null references public.places (id) on delete cascade,
  category_id    uuid not null,
  category_type  public.category_type not null default 'place'
                 check (category_type = 'place'),
  primary key (place_id, category_id),
  foreign key (category_id, category_type)
    references public.categories (id, category_type) on delete cascade
);

-- 2.6 events -------------------------------------------------------------------
create table public.events (
  id           uuid primary key default gen_random_uuid(),
  area_id      uuid references public.areas (id) on delete restrict,
  venue_id     uuid references public.places (id) on delete set null,
  title        text not null check (char_length(btrim(title)) between 1 and 160),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description  text,
  start_time   timestamptz not null,
  end_time     timestamptz,
  ticket_url   text check (ticket_url ~* '^https?://'),
  image_path   text,
  status       public.content_status not null default 'draft',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint events_end_after_start check (end_time is null or end_time >= start_time)
);

-- 2.7 event_categories ---------------------------------------------------------
create table public.event_categories (
  event_id       uuid not null references public.events (id) on delete cascade,
  category_id    uuid not null,
  category_type  public.category_type not null default 'event'
                 check (category_type = 'event'),
  primary key (event_id, category_id),
  foreign key (category_id, category_type)
    references public.categories (id, category_type) on delete cascade
);

-- 2.8 stories ------------------------------------------------------------------
create table public.stories (
  id                uuid primary key default gen_random_uuid(),
  area_id           uuid references public.areas (id) on delete restrict,
  title             text not null check (char_length(btrim(title)) between 1 and 200),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  excerpt           text check (char_length(excerpt) <= 500),
  content           text not null default '',   -- Markdown
  cover_image_path  text,
  author_id         uuid default auth.uid() references public.profiles (id) on delete set null,
  status            public.content_status not null default 'draft',
  published_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint stories_published_has_date check (status <> 'published' or published_at is not null)
);
comment on column public.stories.content is 'Markdown. Render with HTML sanitisation.';

-- 2.9 alerts -------------------------------------------------------------------
create table public.alerts (
  id          uuid primary key default gen_random_uuid(),
  area_id     uuid references public.areas (id) on delete restrict,  -- null = city-wide
  title       text not null check (char_length(btrim(title)) between 1 and 160),
  message     text not null check (char_length(btrim(message)) between 1 and 1000),
  severity    public.alert_severity not null default 'info',
  expires_at  timestamptz,
  status      public.content_status not null default 'draft',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 2.10 enquiries: visitor contact requests -------------------------------------
-- Written only by the server (service_role) after validation; read by the admin.
create table public.enquiries (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 120),
  email       text not null check (
                char_length(email) <= 254
                and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
              ),
  phone       text not null check (phone ~ '^\+?[0-9][0-9 ()-]{5,18}[0-9]$'),
  created_at  timestamptz not null default now()
);
comment on table public.enquiries is
  'Visitor enquiries (personal data). Insert via server API only; admin read only.';


-- -----------------------------------------------------------------------------
-- 3. Indexes (unique constraints are already indexed)
-- -----------------------------------------------------------------------------
create index areas_display_order_idx       on public.areas (display_order);
create index categories_type_idx           on public.categories (category_type);

create index places_area_id_idx            on public.places (area_id);
create index places_status_idx             on public.places (status);
create index place_categories_category_idx on public.place_categories (category_id);

create index events_area_id_idx            on public.events (area_id);
create index events_venue_id_idx           on public.events (venue_id);
create index events_status_idx             on public.events (status);
create index events_published_start_idx    on public.events (start_time) where status = 'published';
create index event_categories_category_idx on public.event_categories (category_id);

create index stories_area_id_idx           on public.stories (area_id);
create index stories_author_id_idx         on public.stories (author_id);
create index stories_status_idx            on public.stories (status);
create index stories_published_at_idx      on public.stories (published_at desc) where status = 'published';

create index alerts_area_id_idx            on public.alerts (area_id);
create index alerts_status_idx             on public.alerts (status);
create index alerts_published_expiry_idx   on public.alerts (expires_at) where status = 'published';

create index enquiries_created_at_idx      on public.enquiries (created_at desc);


-- -----------------------------------------------------------------------------
-- 4. Helper function
-- -----------------------------------------------------------------------------
-- True only for the signed-in client admin. SECURITY DEFINER so it can read
-- profiles regardless of the caller's RLS; it reveals nothing but a boolean.
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = (select auth.uid())
  );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated, service_role;


-- -----------------------------------------------------------------------------
-- 5. Triggers
-- -----------------------------------------------------------------------------

-- 5.1 updated_at ---------------------------------------------------------------
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.areas
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.places
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.events
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.stories
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.alerts
  for each row execute function private.set_updated_at();

-- 5.2 stories.published_at is stamped the first time a story is published ------
create function private.set_story_published_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger set_published_at before insert or update on public.stories
  for each row execute function private.set_story_published_at();


-- -----------------------------------------------------------------------------
-- 6. Table privileges
-- -----------------------------------------------------------------------------
-- Supabase grants ALL on new public tables to anon and authenticated and relies
-- on RLS alone. Start from nothing and grant only what is used, so a policy
-- mistake cannot widen access beyond these grants.
revoke all on
  public.profiles, public.areas, public.categories, public.places,
  public.place_categories, public.events, public.event_categories,
  public.stories, public.alerts, public.enquiries
from anon, authenticated;

-- Public content: readable by everyone (RLS limits rows to published ones).
grant select on
  public.areas, public.categories, public.places, public.place_categories,
  public.events, public.event_categories, public.stories, public.alerts
to anon, authenticated;

-- Admin writes (RLS limits these to the admin). No anon writes anywhere.
grant insert, update, delete on
  public.areas, public.categories, public.places, public.events,
  public.stories, public.alerts
to authenticated;
grant insert, delete on public.place_categories, public.event_categories to authenticated;

-- Admin reads enquiries and their own profile; may rename themselves only.
grant select on public.enquiries, public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

-- Server API inserts enquiries with the service role (explicit for clarity).
grant select, insert on public.enquiries to service_role;


-- -----------------------------------------------------------------------------
-- 7. Row Level Security
-- -----------------------------------------------------------------------------
-- (select ...) wrappers let Postgres evaluate helpers once per statement.

alter table public.profiles         enable row level security;
alter table public.areas            enable row level security;
alter table public.categories       enable row level security;
alter table public.places           enable row level security;
alter table public.place_categories enable row level security;
alter table public.events           enable row level security;
alter table public.event_categories enable row level security;
alter table public.stories          enable row level security;
alter table public.alerts           enable row level security;
alter table public.enquiries        enable row level security;

-- 7.1 profiles -----------------------------------------------------------------
create policy "Admin can read own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "Admin can rename self"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
-- No insert/delete policies: profiles are managed server-side only.

-- 7.2 areas and categories: public taxonomy, admin-managed ---------------------
create policy "Anyone can read areas"
  on public.areas for select to anon, authenticated
  using (true);

create policy "Admin can insert areas"
  on public.areas for insert to authenticated
  with check ((select private.is_admin()));

create policy "Admin can update areas"
  on public.areas for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admin can delete areas"
  on public.areas for delete to authenticated
  using ((select private.is_admin()));

create policy "Anyone can read categories"
  on public.categories for select to anon, authenticated
  using (true);

create policy "Admin can insert categories"
  on public.categories for insert to authenticated
  with check ((select private.is_admin()));

create policy "Admin can update categories"
  on public.categories for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admin can delete categories"
  on public.categories for delete to authenticated
  using ((select private.is_admin()));

-- 7.3 Editorial content: places, events, stories, alerts -----------------------
-- select : everyone sees published rows; the admin sees all.
-- insert/update/delete : admin only (covers publishing and archiving).

-- places
create policy "Public can read published places"
  on public.places for select to anon, authenticated
  using (status = 'published');
create policy "Admin can read all places"
  on public.places for select to authenticated
  using ((select private.is_admin()));
create policy "Admin can insert places"
  on public.places for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admin can update places"
  on public.places for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy "Admin can delete places"
  on public.places for delete to authenticated
  using ((select private.is_admin()));

-- events
create policy "Public can read published events"
  on public.events for select to anon, authenticated
  using (status = 'published');
create policy "Admin can read all events"
  on public.events for select to authenticated
  using ((select private.is_admin()));
create policy "Admin can insert events"
  on public.events for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admin can update events"
  on public.events for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy "Admin can delete events"
  on public.events for delete to authenticated
  using ((select private.is_admin()));

-- stories
create policy "Public can read published stories"
  on public.stories for select to anon, authenticated
  using (status = 'published');
create policy "Admin can read all stories"
  on public.stories for select to authenticated
  using ((select private.is_admin()));
create policy "Admin can insert stories"
  on public.stories for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admin can update stories"
  on public.stories for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy "Admin can delete stories"
  on public.stories for delete to authenticated
  using ((select private.is_admin()));

-- alerts: public sees published and unexpired only
create policy "Public can read live alerts"
  on public.alerts for select to anon, authenticated
  using (status = 'published' and (expires_at is null or expires_at > now()));
create policy "Admin can read all alerts"
  on public.alerts for select to authenticated
  using ((select private.is_admin()));
create policy "Admin can insert alerts"
  on public.alerts for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admin can update alerts"
  on public.alerts for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy "Admin can delete alerts"
  on public.alerts for delete to authenticated
  using ((select private.is_admin()));

-- 7.4 Junction tables follow the visibility of their parent --------------------
create policy "Public can read categories of published places"
  on public.place_categories for select to anon, authenticated
  using (exists (
    select 1 from public.places p where p.id = place_id and p.status = 'published'
  ));
create policy "Admin can read all place categories"
  on public.place_categories for select to authenticated
  using ((select private.is_admin()));
create policy "Admin can tag places"
  on public.place_categories for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admin can untag places"
  on public.place_categories for delete to authenticated
  using ((select private.is_admin()));

create policy "Public can read categories of published events"
  on public.event_categories for select to anon, authenticated
  using (exists (
    select 1 from public.events e where e.id = event_id and e.status = 'published'
  ));
create policy "Admin can read all event categories"
  on public.event_categories for select to authenticated
  using ((select private.is_admin()));
create policy "Admin can tag events"
  on public.event_categories for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admin can untag events"
  on public.event_categories for delete to authenticated
  using ((select private.is_admin()));

-- 7.5 enquiries: admin read only. Inserts come from service_role (bypasses RLS);
-- anon/authenticated have no insert grant at all.
create policy "Admin can read enquiries"
  on public.enquiries for select to authenticated
  using ((select private.is_admin()));


-- -----------------------------------------------------------------------------
-- 8. Image storage
-- -----------------------------------------------------------------------------
-- One public-read bucket for site images. Public URLs work without RLS, so
-- visitors can view images by path but cannot list, upload, replace or delete.
-- Only the admin can write. Size and type are limited by the bucket itself.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', true, 5242880,  -- 5 MiB
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;

create policy "Admin can list media"
  on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select private.is_admin()));

create policy "Admin can upload media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select private.is_admin()));

create policy "Admin can update media"
  on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select private.is_admin()))
  with check (bucket_id = 'media' and (select private.is_admin()));

create policy "Admin can delete media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select private.is_admin()));
