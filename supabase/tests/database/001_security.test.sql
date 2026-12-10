-- =============================================================================
-- Mumbai Local: schema and security tests (pgTAP)
-- -----------------------------------------------------------------------------
-- Run against the LOCAL stack only:   supabase test db
-- Everything runs in one transaction and is rolled back. The users created
-- here are throwaway fixtures inside that transaction, never real accounts.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- -----------------------------------------------------------------------------
-- Fixtures (as postgres)
-- -----------------------------------------------------------------------------
insert into auth.users (id, aud, role, email, created_at, updated_at) values
  ('00000000-0000-4000-8000-00000000a001', 'authenticated', 'authenticated', 'admin@test.invalid',    now(), now()),
  ('00000000-0000-4000-8000-00000000b001', 'authenticated', 'authenticated', 'stranger@test.invalid', now(), now());

-- The profiles table holds at most one admin. A local stack usually already has
-- the real local admin (scripts/create-local-admin.mjs): then the tests act as
-- that admin instead of adding a second one (which the singleton forbids).
-- Nothing is changed for that account; everything here is rolled back.
insert into public.profiles (id, display_name)
select '00000000-0000-4000-8000-00000000a001', 'Test Admin'
where not exists (select 1 from public.profiles);
select set_config('test.admin_id', (select id::text from public.profiles limit 1), true);

insert into public.categories (id, name, slug, category_type) values
  ('00000000-0000-4000-8000-0000000c0001', 'Test cafe',    'test-cafe',    'place'),
  ('00000000-0000-4000-8000-0000000c0002', 'Test concert', 'test-concert', 'event');

insert into public.places (id, area_id, name, slug, status)
select v.id::uuid, a.id, v.name, v.slug, v.status::public.content_status
from (values
  ('00000000-0000-4000-8000-0000000d0001', 'Test published place', 'test-published-place', 'published'),
  ('00000000-0000-4000-8000-0000000d0002', 'Test draft place',     'test-draft-place',     'draft'),
  ('00000000-0000-4000-8000-0000000d0003', 'Test archived place',  'test-archived-place',  'archived')
) as v(id, name, slug, status)
cross join (select id from public.areas where slug = 'colaba') a;

insert into public.place_categories (place_id, category_id) values
  ('00000000-0000-4000-8000-0000000d0001', '00000000-0000-4000-8000-0000000c0001'),
  ('00000000-0000-4000-8000-0000000d0002', '00000000-0000-4000-8000-0000000c0001');

insert into public.events (id, title, slug, start_time, status) values
  ('00000000-0000-4000-8000-0000000e0001', 'Test published event', 'test-published-event', now() + interval '1 day', 'published'),
  ('00000000-0000-4000-8000-0000000e0002', 'Test draft event',     'test-draft-event',     now() + interval '1 day', 'draft'),
  ('00000000-0000-4000-8000-0000000e0003', 'Test archived event',  'test-archived-event',  now() + interval '1 day', 'archived');

insert into public.event_categories (event_id, category_id) values
  ('00000000-0000-4000-8000-0000000e0001', '00000000-0000-4000-8000-0000000c0002'),
  ('00000000-0000-4000-8000-0000000e0002', '00000000-0000-4000-8000-0000000c0002');

insert into public.stories (title, slug, status) values
  ('Test published story', 'test-published-story', 'published'),
  ('Test draft story',     'test-draft-story',     'draft'),
  ('Test archived story',  'test-archived-story',  'archived');

insert into public.alerts (title, message, status, expires_at) values
  ('Test live alert',     'Live',     'published', now() + interval '1 hour'),
  ('Test expired alert',  'Expired',  'published', now() - interval '1 hour'),
  ('Test draft alert',    'Draft',    'draft',     null),
  ('Test archived alert', 'Archived', 'archived',  null);

insert into public.enquiries (name, email, phone)
values ('Test Visitor', 'visitor@test.invalid', '+91 98765 43210');


-- =============================================================================
-- A. Structure, seed and constraints (as postgres)
-- =============================================================================
select is((select count(*)::int from public.areas), 8, 'seed: exactly eight areas');

select results_eq(
  $$ select slug from public.areas order by display_order $$,
  array['colaba','fort-kala-ghoda','bandra','juhu','andheri','dadar','lower-parel','powai'],
  'seed: areas have the approved slugs in display order'
);

select is_empty(
  $$ select slug from public.areas where description is null or btrim(description) = '' $$,
  'seed: every area has a description'
);

select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'every public table has RLS enabled'
);

select has_table('public', 'event_categories', 'event_categories exists');
select has_table('public', 'enquiries',        'enquiries exists');
select hasnt_table('public', 'submissions',    'submissions has been removed');
select hasnt_column('public', 'profiles', 'role', 'profiles has no role column (no editor role)');
select ok(not exists (select 1 from pg_type where typname in ('staff_role', 'review_status')),
          'no staff_role / review_status types remain');
select ok(not exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
                      where t.typname = 'content_status' and e.enumlabel = 'in_review'),
          'content_status has no in_review value');
select results_eq(
  -- column_name is sql_identifier (collation "C"); pin it to the default
  -- collation so the row comparison against a text[] literal is well-defined.
  $$ select columns.column_name::text collate "default" from information_schema.columns
     where table_schema = 'public' and table_name = 'enquiries' order by ordinal_position $$,
  -- 005_v29_content_fields.sql added the suggestion fields and a status.
  array['id','name','email','phone','created_at',
        'enquiry_type','subject','message','links','area_id','event_date','event_time','status','updated_at'],
  'enquiries has exactly the expected columns (no unexpected personal data)'
);

select throws_ok(
  $$ insert into public.profiles (id, display_name)
     values ('00000000-0000-4000-8000-00000000b001', 'Second admin') $$,
  '23505', null, 'only one admin profile can exist'
);
select throws_ok(
  $$ insert into public.places (area_id, name, slug)
     select id, 'Bad slug', 'Bad Slug!' from public.areas where slug = 'colaba' $$,
  '23514', null, 'invalid slug is rejected'
);
select throws_ok(
  $$ insert into public.places (area_id, name, slug)
     select id, 'Duplicate', 'test-published-place' from public.areas where slug = 'colaba' $$,
  '23505', null, 'duplicate slug is rejected'
);
select throws_ok(
  $$ insert into public.events (title, slug, start_time, end_time)
     values ('Backwards', 'test-backwards', now(), now() - interval '1 hour') $$,
  '23514', null, 'event cannot end before it starts'
);
select throws_ok(
  $$ insert into public.events (title, slug, start_time, ticket_url)
     values ('Bad link', 'test-bad-link', now(), 'javascript:alert(1)') $$,
  '23514', null, 'ticket_url must be http(s)'
);
select throws_ok(
  $$ insert into public.place_categories (place_id, category_id)
     values ('00000000-0000-4000-8000-0000000d0003', '00000000-0000-4000-8000-0000000c0002') $$,
  '23503', null, 'an event category cannot be attached to a place'
);
select throws_ok(
  $$ insert into public.event_categories (event_id, category_id)
     values ('00000000-0000-4000-8000-0000000e0003', '00000000-0000-4000-8000-0000000c0001') $$,
  '23503', null, 'a place category cannot be attached to an event'
);
select throws_ok(
  $$ insert into public.enquiries (name, email, phone) values ('X', 'not-an-email', '+91 98765 43210') $$,
  '23514', null, 'enquiry email is validated'
);
select throws_ok(
  $$ insert into public.enquiries (name, email, phone) values ('X', 'x@test.invalid', 'call me') $$,
  '23514', null, 'enquiry phone is validated'
);
select throws_ok(
  $$ delete from public.areas where slug = 'colaba' $$,
  '23503', null, 'an area with content cannot be deleted'
);

-- Privilege checks (independent of RLS)
select is_empty(
  $$ select c.relname, p.priv
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
     cross join unnest(array['INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) as p(priv)
     where n.nspname = 'public' and c.relkind = 'r'
       -- DELETE/TRUNCATE/TRIGGER are table-level only; has_any_column_privilege
       -- rejects them, but also catches column-level INSERT/UPDATE/REFERENCES.
       and case when p.priv in ('INSERT','UPDATE','REFERENCES')
                then has_any_column_privilege('anon', c.oid, p.priv)
                else has_table_privilege('anon', c.oid, p.priv) end $$,
  'anon has no write privilege on any public table'
);
select ok(not has_any_column_privilege('anon', 'public.enquiries', 'SELECT'), 'anon cannot select enquiries');
select ok(not has_any_column_privilege('anon', 'public.profiles',  'SELECT'), 'anon cannot select profiles');
select ok(not has_any_column_privilege('authenticated', 'public.enquiries', 'INSERT'),
          'authenticated cannot insert enquiries (server API only)');
select ok(not has_any_column_privilege('authenticated', 'public.profiles', 'INSERT'),
          'authenticated cannot create profiles');
select ok(not has_column_privilege('authenticated', 'public.profiles', 'id', 'UPDATE'),
          'authenticated cannot change a profile id');

-- Storage bucket
select results_eq(
  $$ select public, file_size_limit from storage.buckets where id = 'media' $$,
  $$ values (true, 5242880::bigint) $$,
  'media bucket exists, public-read, 5 MiB limit'
);


-- =============================================================================
-- B. Anonymous visitor
-- =============================================================================
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select is((select count(*)::int from public.areas), 8, 'anon: can read all eight areas');
-- Only this file's fixtures are compared, so real/demo content in a local database doesn't matter.
select results_eq($$ select slug from public.places  where slug like 'test-%' $$, array['test-published-place'], 'anon: sees only published places');
select results_eq($$ select slug from public.events  where slug like 'test-%' $$, array['test-published-event'], 'anon: sees only published events');
select results_eq($$ select slug from public.stories where slug like 'test-%' $$, array['test-published-story'], 'anon: sees only published stories');
select results_eq($$ select title from public.alerts where title like 'Test %' $$, array['Test live alert'],      'anon: sees only published, unexpired alerts');
select results_eq($$ select place_id from public.place_categories where place_id::text like '00000000-0000-4000-8000-0000000d%' $$,
                  array['00000000-0000-4000-8000-0000000d0001'::uuid], 'anon: sees tags of published places only');
select results_eq($$ select event_id from public.event_categories where event_id::text like '00000000-0000-4000-8000-0000000e%' $$,
                  array['00000000-0000-4000-8000-0000000e0001'::uuid], 'anon: sees tags of published events only');

select throws_ok($$ select * from public.enquiries $$, '42501', null, 'anon: cannot read enquiries');
select throws_ok($$ select * from public.profiles  $$, '42501', null, 'anon: cannot read profiles');
select throws_ok($$ insert into public.enquiries (name, email, phone) values ('A', 'a@test.invalid', '+91 98765 43210') $$,
                 '42501', null, 'anon: cannot insert enquiries directly');
select throws_ok($$ insert into public.places (area_id, name, slug)
                    select id, 'Anon place', 'anon-place' from public.areas limit 1 $$,
                 '42501', null, 'anon: cannot create places');
select throws_ok($$ update public.places set status = 'published' $$, '42501', null, 'anon: cannot update places');
select throws_ok($$ delete from public.places $$,                     '42501', null, 'anon: cannot delete places');
select throws_ok($$ insert into public.stories (title, slug) values ('Anon', 'anon-story') $$,
                 '42501', null, 'anon: cannot create stories');
select throws_ok($$ update public.areas set name = 'Hacked' $$, '42501', null, 'anon: cannot modify areas');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('media', 'anon/upload.webp') $$,
                 '42501', null, 'anon: cannot upload to media');

reset role;


-- =============================================================================
-- C. Signed-in user who is NOT the admin (stands in for any "editor" or
--    unauthorised account: there is no editor role, so they get nothing extra)
-- =============================================================================
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-4000-8000-00000000b001", "role": "authenticated"}';

select ok(not private.is_admin(), 'stranger: is_admin() is false');
select results_eq($$ select slug from public.places where slug like 'test-%' $$, array['test-published-place'], 'stranger: sees only published places');
select is_empty($$ select * from public.enquiries $$, 'stranger: cannot read enquiries');
select is_empty($$ select * from public.profiles  $$, 'stranger: cannot read profiles');
select throws_ok($$ insert into public.places (area_id, name, slug)
                    select id, 'Stranger place', 'stranger-place' from public.areas limit 1 $$,
                 '42501', null, 'stranger: cannot create places');
select throws_ok($$ insert into public.enquiries (name, email, phone) values ('S', 's@test.invalid', '+91 98765 43210') $$,
                 '42501', null, 'stranger: cannot insert enquiries directly');
select throws_ok($$ insert into public.profiles (id, display_name) values ('00000000-0000-4000-8000-00000000b001', 'Me') $$,
                 '42501', null, 'stranger: cannot make themselves admin');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('media', 'stranger/upload.webp') $$,
                 '42501', null, 'stranger: cannot upload to media');

-- Updates and deletes are silently filtered by RLS (0 rows); verified below.
update public.places  set status = 'published' where slug = 'test-draft-place';
update public.stories set title  = 'Defaced'   where slug = 'test-published-story';
delete from public.events  where slug = 'test-published-event';
update public.areas   set name   = 'Defaced'   where slug = 'colaba';

reset role;

select is((select status::text from public.places where slug = 'test-draft-place'), 'draft',
          'stranger: could not publish a draft');
select is((select title from public.stories where slug = 'test-published-story'), 'Test published story',
          'stranger: could not edit a published story');
select ok(exists (select 1 from public.events where slug = 'test-published-event'),
          'stranger: could not delete an event');
select is((select name from public.areas where slug = 'colaba'), 'Colaba',
          'stranger: could not rename an area');


-- =============================================================================
-- D. The authorised client admin
-- =============================================================================
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', current_setting('test.admin_id'), 'role', 'authenticated')::text, true);

-- Counts only look at this file's fixtures, so existing local content doesn't matter.
select ok(private.is_admin(), 'admin: is_admin() is true');
select is((select count(*)::int from public.places where slug like 'test-%'),  3, 'admin: sees places in every status');
select is((select count(*)::int from public.alerts where title like 'Test %'), 4, 'admin: sees alerts in every status');
select is((select count(*)::int from public.enquiries where email like '%@test.invalid'), 1, 'admin: can read enquiries');
select is((select count(*)::int from public.profiles where id::text = current_setting('test.admin_id')), 1,
          'admin: can read own profile');

select lives_ok($$ insert into public.places (area_id, name, slug)
                   select id, 'Admin place', 'admin-place' from public.areas where slug = 'bandra' $$,
                'admin: can create a place');
select is((select status::text from public.places where slug = 'admin-place'), 'draft', 'admin: new place defaults to draft');
select lives_ok($$ update public.places set description = 'Edited' where slug = 'admin-place' $$, 'admin: can edit a place');
select lives_ok($$ insert into public.place_categories (place_id, category_id)
                   select id, '00000000-0000-4000-8000-0000000c0001' from public.places where slug = 'admin-place' $$,
                'admin: can tag a place');
select lives_ok($$ update public.places set status = 'published' where slug = 'admin-place' $$, 'admin: can publish a place');
select is((select status::text from public.places where slug = 'admin-place'), 'published', 'admin: place is now published');

select lives_ok($$ insert into public.events (title, slug, start_time) values ('Admin event', 'admin-event', now() + interval '2 days') $$,
                'admin: can create an event');
select lives_ok($$ update public.events set status = 'published' where slug = 'admin-event' $$, 'admin: can publish an event');
select lives_ok($$ update public.events set status = 'archived'  where slug = 'admin-event' $$, 'admin: can archive an event');

select lives_ok($$ insert into public.stories (title, slug, content) values ('Admin story', 'admin-story', '# Hello') $$,
                'admin: can create a story');
select is((select author_id from public.stories where slug = 'admin-story'),
          current_setting('test.admin_id')::uuid, 'admin: story author defaults to the admin');
select is((select published_at from public.stories where slug = 'admin-story'), null, 'admin: draft story has no published_at');
select lives_ok($$ update public.stories set status = 'published' where slug = 'admin-story' $$, 'admin: can publish a story');
select isnt((select published_at from public.stories where slug = 'admin-story'), null, 'admin: publishing stamps published_at');
select lives_ok($$ update public.stories set status = 'archived' where slug = 'admin-story' $$, 'admin: can archive a story');

select lives_ok($$ insert into public.alerts (title, message, severity, status) values ('Admin alert', 'Hi', 'warning', 'published') $$,
                'admin: can create and publish an alert');
select lives_ok($$ insert into public.categories (name, slug, category_type) values ('Admin cat', 'admin-cat', 'event') $$,
                'admin: can create a category');
select lives_ok($$ update public.profiles set display_name = 'Renamed Admin' $$, 'admin: can rename self');
select throws_ok($$ update public.profiles set id = '00000000-0000-4000-8000-00000000b001' $$,
                 '42501', null, 'admin: cannot change profile id');
select throws_ok($$ insert into public.enquiries (name, email, phone) values ('A', 'a@test.invalid', '+91 98765 43210') $$,
                 '42501', null, 'admin: cannot insert enquiries (server API only)');

select lives_ok($$ insert into storage.objects (bucket_id, name) values ('media', 'test/admin-upload.webp') $$,
                'admin: can upload to media');
select is((select count(*)::int from storage.objects where bucket_id = 'media' and name = 'test/admin-upload.webp'), 1,
          'admin: can list media');

reset role;

-- Visibility after the admin's changes, as anon
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';
select ok(exists (select 1 from public.places where slug = 'admin-place'), 'anon: sees the place the admin published');
select ok(not exists (select 1 from public.events  where slug = 'admin-event'), 'anon: does not see the archived event');
select ok(not exists (select 1 from public.stories where slug = 'admin-story'), 'anon: does not see the archived story');
select is_empty($$ select * from storage.objects where bucket_id = 'media' $$, 'anon: cannot list media objects');
reset role;

-- Stranger still cannot touch the admin's upload
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-4000-8000-00000000b001", "role": "authenticated"}';
select is_empty($$ select * from storage.objects where bucket_id = 'media' $$, 'stranger: cannot list media objects');
-- Either RLS filters the delete to 0 rows or Storage's own guard raises; both
-- are acceptable, so swallow the error and check the object survived.
do $$ begin
  delete from storage.objects where bucket_id = 'media';
exception when others then null;
end $$;
reset role;
select is((select count(*)::int from storage.objects where name = 'test/admin-upload.webp'), 1,
          'stranger: could not delete media');


-- =============================================================================
-- E. Server API (service_role) can record enquiries
-- =============================================================================
set local role service_role;
select lives_ok($$ insert into public.enquiries (name, email, phone) values ('Server', 'server@test.invalid', '022 2345 6789') $$,
                'service_role: can insert an enquiry');
reset role;


select * from finish();
rollback;
