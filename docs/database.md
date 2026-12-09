# Database

Mumbai Local uses Supabase: PostgreSQL, Auth and Storage.

| File | Contents |
| --- | --- |
| [`supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql) | Tables, constraints, indexes, triggers, grants, RLS and the `media` storage bucket |
| [`supabase/seed.sql`](../supabase/seed.sql) | The eight approved areas only. No other content is seeded |
| [`supabase/tests/database/001_security.test.sql`](../supabase/tests/database/001_security.test.sql) | pgTAP tests for the schema, permissions and storage. Run with `supabase test db` |

## Who can do what

There are only two kinds of user:

| | Visitor (no account) | Client admin |
| --- | --- | --- |
| Areas, categories | Read | Full |
| Places, events, stories | Read **published** only | Create, edit, publish, archive, delete |
| Alerts | Read published and unexpired | Same as above |
| Place / event categories | Read for published items | Tag and untag |
| Enquiries | **None**. Visitors submit through the server API | Read |
| Images (`media` bucket) | View by public URL. Cannot list, upload or delete | Upload, replace, list, delete |
| Profiles | None | Read own, rename self |

- **The admin**: the auth user whose id is in `public.profiles`. The table can hold only one row, because a unique column is always `true`.
- **Other accounts**: any other signed-in account is treated as a visitor. Public sign-up must be disabled (see below).
- **Enquiries**: only the `service_role` can insert them, from a Next.js route handler. `anon` and `authenticated` have no insert privilege at all.
- **Defence in depth**: Supabase's default "grant everything to anon/authenticated" is revoked. Only the privileges listed above are granted back, and RLS then limits the rows.

## Tables and relationships

```
auth.users 1──0..1 profiles (single row) ──< stories.author_id   (set null)

areas 1──< places                     (restrict: an area in use cannot be deleted)
areas 1──< events.area_id   (nullable, restrict)
areas 1──< stories.area_id  (nullable, restrict)
areas 1──< alerts.area_id   (nullable, restrict; null = city-wide)

places >──< categories[type=place]  via place_categories  (cascade)
events >──< categories[type=event]  via event_categories  (cascade)
places 1──< events.venue_id (nullable, set null)

enquiries   standalone: name, email, phone, created_at
```

- **Constraints**
  - Slugs are unique, lowercase and hyphenated.
  - `end_time >= start_time`.
  - `ticket_url` must be `http(s)`.
  - Enquiry email and phone formats are checked.
  - A published story always has a `published_at`.
- **Triggers**
  - `updated_at` is maintained automatically.
  - `stories.published_at` is set the first time a story is published.
- **Statuses**: content is `draft`, `published` or `archived`.

## Required settings

| Setting | Local (`supabase/config.jsonc`) | Hosted (Dashboard) |
| --- | --- | --- |
| Disable public sign-up | `auth.enable_signup: false` (already set) | Authentication → Sign In / Providers → turn off **Allow new users to sign up** |
| Service role key | Server-only env var, never `NEXT_PUBLIC_` | Same |

### Creating the client admin (hosted, done once by you)

1. Dashboard → Authentication → Users → **Add user**, using the client's email and a strong password.
2. In the SQL editor, run:
   `insert into public.profiles (id, display_name) values ('<that user id>', '<Client name>');`

## Application rules (for the upcoming API and dashboard code)

- **Enquiry form**: post it to a route handler that validates input and rate-limits, then inserts with a server-only Supabase client using `SUPABASE_SERVICE_ROLE_KEY`.
- **Admin dashboard**: protect it on the server.
  - Check the session with `supabase.auth.getUser()` (not `getSession()`).
  - Confirm a `profiles` row exists for that user.
  - Redirect everyone else.
  - RLS still blocks writes even if this check were bypassed.
- **Stories**: render `stories.content` (Markdown) with HTML sanitisation.
