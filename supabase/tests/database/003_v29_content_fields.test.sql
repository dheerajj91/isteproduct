-- =============================================================================
-- Mumbai Local: tests for 005_v29_content_fields.sql (pgTAP)
-- -----------------------------------------------------------------------------
-- Run against the LOCAL stack only:   supabase test db
-- One transaction, rolled back. Works whether or not a local admin exists.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- Fixtures (as postgres) ------------------------------------------------------
insert into auth.users (id, aud, role, email, created_at, updated_at) values
  ('00000000-0000-4000-8000-00000003a001', 'authenticated', 'authenticated', 'admin3@test.invalid',    now(), now()),
  ('00000000-0000-4000-8000-00000003b001', 'authenticated', 'authenticated', 'stranger3@test.invalid', now(), now());

insert into public.profiles (id, display_name)
select '00000000-0000-4000-8000-00000003a001', 'Test Admin'
where not exists (select 1 from public.profiles);
select set_config('test.admin_id', (select id::text from public.profiles limit 1), true);

insert into public.topics (id, name, slug, display_order)
values ('00000000-0000-4000-8000-00000003f001', 'Test3 topic', 'test3-topic', 99);

insert into public.stories (title, slug, status, topic_id)
values ('Test3 story', 'test3-story', 'draft', '00000000-0000-4000-8000-00000003f001');

insert into public.enquiries (id, name, email, phone)
values ('00000000-0000-4000-8000-00000003e001', 'Old style', 'old3@test.invalid', '+91 98765 43210');


-- =============================================================================
-- A. Structure and constraints (as postgres)
-- =============================================================================
select has_table('public', 'topics', 'topics exists');
select ok((select count(*) from public.topics
           where slug in ('local-news','new-openings','community-stories','cultural-developments','city-disruptions')) = 5,
          'the five v29 topics exist');
select ok((select relrowsecurity from pg_class where oid = 'public.topics'::regclass), 'RLS is on for topics');

select has_column('public', 'places',  'google_maps_url', 'places.google_maps_url');
select has_column('public', 'places',  'body',            'places.body');
select has_column('public', 'events',  'venue_name',      'events.venue_name');
select has_column('public', 'events',  'address',         'events.address');
select has_column('public', 'events',  'google_maps_url', 'events.google_maps_url');
select has_column('public', 'events',  'body',            'events.body');
select has_column('public', 'stories', 'topic_id',        'stories.topic_id');
select has_column('public', 'alerts',  'topic_id',        'alerts.topic_id');

-- Old-style enquiries (name, email, phone only) still work, with safe defaults.
select is((select enquiry_type::text from public.enquiries where id = '00000000-0000-4000-8000-00000003e001'), 'other',
          'existing-style enquiry defaults to type other');
select is((select status::text from public.enquiries where id = '00000000-0000-4000-8000-00000003e001'), 'new',
          'existing-style enquiry defaults to status new');

select lives_ok($$ insert into public.enquiries (name, email) values ('No phone', 'nophone3@test.invalid') $$,
                'enquiry phone is optional');
select throws_ok($$ insert into public.enquiries (name, email, phone) values ('X', 'x3@test.invalid', 'call me') $$,
                 '23514', null, 'a given phone is still validated');
select lives_ok($$ insert into public.enquiries (name, email, enquiry_type, subject, message, links, event_date, event_time, area_id)
                   select 'Suggester', 's3@test.invalid', 'event', 'Jazz night', 'Every Friday',
                          array['https://example.com/a','http://example.com/b'], '2026-12-20', '18:30', id
                   from public.areas where slug = 'bandra' $$,
                'a full suggestion can be stored');
select throws_ok($$ insert into public.enquiries (name, email, links)
                    values ('X', 'x3b@test.invalid', array['https://a.test','https://b.test','https://c.test','https://d.test']) $$,
                 '23514', null, 'at most 3 links');
select throws_ok($$ insert into public.enquiries (name, email, links) values ('X', 'x3c@test.invalid', array['javascript:alert(1)']) $$,
                 '23514', null, 'links must be http(s)');

select throws_ok($$ insert into public.places (area_id, name, slug, google_maps_url)
                    select id, 'X', 'test3-bad-place', 'http://maps.google.com/x' from public.areas where slug = 'colaba' $$,
                 '23514', null, 'places.google_maps_url must be https');
select throws_ok($$ insert into public.events (title, slug, start_time, google_maps_url)
                    values ('X', 'test3-bad-map', now(), 'javascript:alert(1)') $$,
                 '23514', null, 'events.google_maps_url must be https');

select throws_ok($$ delete from public.topics where id = '00000000-0000-4000-8000-00000003f001' $$,
                 '23503', null, 'a topic in use cannot be deleted');

select ok(not has_any_column_privilege('anon', 'public.topics', 'INSERT'), 'anon cannot insert topics');
select ok(not has_table_privilege('anon', 'public.enquiries', 'UPDATE'), 'anon cannot update enquiries');
select ok(has_column_privilege('authenticated', 'public.enquiries', 'status', 'UPDATE'), 'authenticated may update enquiry status (RLS: admin only)');
select ok(not has_column_privilege('authenticated', 'public.enquiries', 'message', 'UPDATE'), 'nobody can edit the visitor''s message');
select ok(not has_column_privilege('authenticated', 'public.enquiries', 'email', 'UPDATE'), 'nobody can edit the visitor''s email');


-- =============================================================================
-- B. Visitor (anon)
-- =============================================================================
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select ok((select count(*) from public.topics) >= 6, 'anon: can read topics');
select throws_ok($$ insert into public.topics (name, slug) values ('Anon', 'anon-topic') $$,
                 '42501', null, 'anon: cannot create topics');
select throws_ok($$ update public.enquiries set status = 'closed' $$, '42501', null, 'anon: cannot update enquiries');


-- =============================================================================
-- C. Signed-in non-admin ("stranger")
-- =============================================================================
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-4000-8000-00000003b001", "role": "authenticated"}';

select throws_ok($$ insert into public.topics (name, slug) values ('Stranger', 'stranger-topic') $$,
                 '42501', null, 'stranger: cannot create topics');
select is_empty($$ update public.topics set name = 'Hacked' where slug = 'test3-topic' returning id $$,
                'stranger: cannot rename topics');
select is_empty($$ update public.enquiries set status = 'closed' returning id $$,
                'stranger: cannot change enquiry status');


-- =============================================================================
-- D. The admin
-- =============================================================================
reset role;
select set_config('request.jwt.claims',
  json_build_object('sub', current_setting('test.admin_id'), 'role', 'authenticated')::text, true);
set local role authenticated;

select lives_ok($$ insert into public.topics (name, slug) values ('Admin topic', 'test3-admin-topic') $$,
                'admin: can create a topic');
select lives_ok($$ update public.topics set name = 'Admin topic 2' where slug = 'test3-admin-topic' $$,
                'admin: can rename a topic');
select lives_ok($$ delete from public.topics where slug = 'test3-admin-topic' $$,
                'admin: can delete an unused topic');

select lives_ok($$ update public.enquiries set status = 'in_review' where id = '00000000-0000-4000-8000-00000003e001' $$,
                'admin: can change enquiry status');
select throws_ok($$ update public.enquiries set message = 'Edited' where id = '00000000-0000-4000-8000-00000003e001' $$,
                 '42501', null, 'admin: cannot edit the visitor''s words');

select lives_ok($$ insert into public.places (area_id, name, slug, google_maps_url, body)
                   select id, 'Test3 place', 'test3-place',
                          'https://www.google.com/maps/search/?api=1&query=Test', 'Long text'
                   from public.areas where slug = 'powai' $$,
                'admin: can save a place with a maps link and body');
select lives_ok($$ insert into public.events (title, slug, start_time, venue_name, address, google_maps_url, body)
                   values ('Test3 event', 'test3-event', now() + interval '1 day', 'NCPA', 'Nariman Point',
                           'https://maps.app.goo.gl/abc', 'Long text') $$,
                'admin: can save an event with venue name, address and maps link');
select lives_ok($$ update public.alerts set topic_id = '00000000-0000-4000-8000-00000003f001' where false $$,
                'admin: can set an alert topic');

select * from finish();
rollback;
