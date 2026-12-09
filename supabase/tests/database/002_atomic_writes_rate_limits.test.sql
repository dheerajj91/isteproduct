-- =============================================================================
-- Mumbai Local: atomic place/event saves (migration 004) and the shared
-- rate-limit store (migration 003). pgTAP, LOCAL stack only: supabase test db
-- -----------------------------------------------------------------------------
-- Everything runs in one transaction and is rolled back: nothing persists.
-- Independent of existing data: fixtures use test-only ids and slugs. The
-- existing admin profile, if there is one, is only READ (to act as the admin);
-- a throwaway admin is created inside the transaction only if none exists.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- -----------------------------------------------------------------------------
-- Fixtures (as postgres)
-- -----------------------------------------------------------------------------
insert into auth.users (id, aud, role, email, created_at, updated_at) values
  ('00000000-0000-4000-8000-00000002a001', 'authenticated', 'authenticated', 'admin2@test.invalid',    now(), now()),
  ('00000000-0000-4000-8000-00000002b001', 'authenticated', 'authenticated', 'stranger2@test.invalid', now(), now());

insert into public.profiles (id, display_name)
select '00000000-0000-4000-8000-00000002a001', 'Test Admin'
where not exists (select 1 from public.profiles);

insert into public.categories (id, name, slug, category_type) values
  ('00000000-0000-4000-8000-00000002c001', 'Test2 cafe',  'test2-cafe',  'place'),
  ('00000000-0000-4000-8000-00000002c002', 'Test2 bar',   'test2-bar',   'place'),
  ('00000000-0000-4000-8000-00000002c003', 'Test2 gig',   'test2-gig',   'event');

insert into public.places (id, area_id, name, slug, status)
select '00000000-0000-4000-8000-00000002d001', a.id, 'Test2 place', 'test2-place', 'draft'
from public.areas a where a.slug = 'colaba';
insert into public.places (id, area_id, name, slug, status)
select '00000000-0000-4000-8000-00000002d002', a.id, 'Test2 other', 'test2-other', 'draft'
from public.areas a where a.slug = 'colaba';
insert into public.place_categories (place_id, category_id)
values ('00000000-0000-4000-8000-00000002d001', '00000000-0000-4000-8000-00000002c001');

-- -----------------------------------------------------------------------------
-- Privileges (as postgres)
-- -----------------------------------------------------------------------------
select ok(not has_function_privilege('anon', 'public.admin_save_tagged_item(text, uuid, jsonb, uuid[])', 'execute'),
  'anon cannot call admin_save_tagged_item');
select ok(has_function_privilege('authenticated', 'public.admin_save_tagged_item(text, uuid, jsonb, uuid[])', 'execute'),
  'authenticated can call admin_save_tagged_item (RLS still decides what it may write)');
select is((select prosecdef from pg_proc where oid = 'public.admin_save_tagged_item(text, uuid, jsonb, uuid[])'::regprocedure),
  false, 'admin_save_tagged_item runs as the caller (security invoker)');

select ok(not has_function_privilege('anon', 'public.rate_limit_hit(text, integer, integer)', 'execute'),
  'anon cannot call rate_limit_hit');
select ok(not has_function_privilege('authenticated', 'public.rate_limit_hit(text, integer, integer)', 'execute'),
  'authenticated cannot call rate_limit_hit');
select ok(has_function_privilege('service_role', 'public.rate_limit_hit(text, integer, integer)', 'execute'),
  'service_role can call rate_limit_hit');
select ok(not has_table_privilege('anon', 'public.rate_limits', 'select'), 'anon cannot read rate_limits');
select ok(not has_table_privilege('authenticated', 'public.rate_limits', 'select'), 'authenticated cannot read rate_limits');
select ok(not has_table_privilege('authenticated', 'public.rate_limits', 'delete'), 'authenticated cannot clear rate_limits');
select is((select relrowsecurity from pg_class where oid = 'public.rate_limits'::regclass), true,
  'rate_limits has row level security enabled');

-- -----------------------------------------------------------------------------
-- As the admin
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', (select id from public.profiles limit 1), 'role', 'authenticated')::text, true);
set local role authenticated;

-- Create: row + categories together.
select isnt(
  public.admin_save_tagged_item('places', null,
    jsonb_build_object('name', 'Test2 new', 'slug', 'test2-new',
                       'area_id', (select id from public.areas where slug = 'colaba'), 'wifi', true),
    array['00000000-0000-4000-8000-00000002c001', '00000000-0000-4000-8000-00000002c002']::uuid[]),
  null, 'create returns the new id');
select results_eq(
  $$ select c.slug::text from public.place_categories pc join public.categories c on c.id = pc.category_id
     join public.places p on p.id = pc.place_id where p.slug = 'test2-new' order by 1 $$,
  $$ values ('test2-bar'), ('test2-cafe') $$,
  'the new place has both categories');
select is((select wifi from public.places where slug = 'test2-new'), true, 'typed values are stored (boolean)');
select is((select status::text from public.places where slug = 'test2-new'), 'draft', 'columns not sent keep their default');

-- Create that fails in the category step: no row is left behind.
select throws_ok(
  $$ select public.admin_save_tagged_item('places', null,
       jsonb_build_object('name', 'Test2 bad', 'slug', 'test2-bad',
                          'area_id', (select id from public.areas where slug = 'colaba')),
       array['00000000-0000-4000-8000-0000deadbeef']::uuid[]) $$,
  '23503', null, 'create with a missing category fails');
select is((select count(*)::int from public.places where slug = 'test2-bad'), 0,
  'failed create: no place without categories is left behind');

select throws_ok(
  $$ select public.admin_save_tagged_item('places', null,
       jsonb_build_object('name', 'Test2 bad', 'slug', 'test2-bad',
                          'area_id', (select id from public.areas where slug = 'colaba')),
       array['00000000-0000-4000-8000-00000002c003']::uuid[]) $$,
  '23503', null, 'create with an EVENT category on a place fails');
select is((select count(*)::int from public.places where slug = 'test2-bad'), 0,
  'failed create (wrong category type): nothing is left behind');

-- Update that fails in the category step: row AND old categories unchanged.
select throws_ok(
  $$ select public.admin_save_tagged_item('places', '00000000-0000-4000-8000-00000002d001',
       '{"name": "Renamed"}'::jsonb, array['00000000-0000-4000-8000-0000deadbeef']::uuid[]) $$,
  '23503', null, 'update with a missing category fails');
select is((select name from public.places where id = '00000000-0000-4000-8000-00000002d001'), 'Test2 place',
  'failed update: the row is unchanged');
select results_eq(
  $$ select category_id from public.place_categories where place_id = '00000000-0000-4000-8000-00000002d001' $$,
  $$ values ('00000000-0000-4000-8000-00000002c001'::uuid) $$,
  'failed update: the old categories are still there');

-- Update whose row change fails: categories untouched too.
select throws_ok(
  $$ select public.admin_save_tagged_item('places', '00000000-0000-4000-8000-00000002d001',
       '{"slug": "test2-other"}'::jsonb, array[]::uuid[]) $$,
  '23505', null, 'update to a duplicate slug fails');
select results_eq(
  $$ select category_id from public.place_categories where place_id = '00000000-0000-4000-8000-00000002d001' $$,
  $$ values ('00000000-0000-4000-8000-00000002c001'::uuid) $$,
  'failed update (duplicate slug): categories were not removed');

-- Successful updates.
select is(public.admin_save_tagged_item('places', '00000000-0000-4000-8000-00000002d001',
    '{}'::jsonb, array['00000000-0000-4000-8000-00000002c002']::uuid[]),
  '00000000-0000-4000-8000-00000002d001'::uuid, 'categories-only update returns the id');
select results_eq(
  $$ select category_id from public.place_categories where place_id = '00000000-0000-4000-8000-00000002d001' $$,
  $$ values ('00000000-0000-4000-8000-00000002c002'::uuid) $$,
  'categories-only update replaces the categories');

select lives_ok(
  $$ select public.admin_save_tagged_item('places', '00000000-0000-4000-8000-00000002d001',
       '{"name": "Renamed", "noise_level": null}'::jsonb, null) $$,
  'values-only update works');
select is((select name from public.places where id = '00000000-0000-4000-8000-00000002d001'), 'Renamed',
  'values-only update changes the row');
select results_eq(
  $$ select category_id from public.place_categories where place_id = '00000000-0000-4000-8000-00000002d001' $$,
  $$ values ('00000000-0000-4000-8000-00000002c002'::uuid) $$,
  'null category list leaves the categories unchanged');

select lives_ok(
  $$ select public.admin_save_tagged_item('places', '00000000-0000-4000-8000-00000002d001', '{}'::jsonb, array[]::uuid[]) $$,
  'an empty category list is allowed');
select is((select count(*)::int from public.place_categories where place_id = '00000000-0000-4000-8000-00000002d001'), 0,
  'an empty category list removes all categories');

select is(public.admin_save_tagged_item('places', '00000000-0000-4000-8000-0000000fffff', '{"name": "x"}'::jsonb, null),
  null, 'update of a missing row returns null');

-- Bad input.
select throws_ok(
  $$ select public.admin_save_tagged_item('places', '00000000-0000-4000-8000-00000002d001', '{"nope": 1}'::jsonb, null) $$,
  '42703', null, 'unknown columns are refused');
select throws_ok(
  $$ select public.admin_save_tagged_item('places', '00000000-0000-4000-8000-00000002d001', '{"id": "00000000-0000-4000-8000-000000000001"}'::jsonb, null) $$,
  '42703', null, 'the id column cannot be written');
select throws_ok(
  $$ select public.admin_save_tagged_item('profiles', null, '{"display_name": "x"}'::jsonb, null) $$,
  '22023', null, 'only places and events are supported');

-- -----------------------------------------------------------------------------
-- As a signed-in account that is NOT the admin: RLS blocks the writes
-- -----------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000002b001", "role": "authenticated"}', true);
set local role authenticated;

select throws_ok(
  $$ select public.admin_save_tagged_item('places', null,
       jsonb_build_object('name', 'Test2 evil', 'slug', 'test2-evil',
                          'area_id', '00000000-0000-4000-8000-000000000000'), null) $$,
  '42501', null, 'a non-admin cannot create through the function');
select is(public.admin_save_tagged_item('places', '00000000-0000-4000-8000-00000002d002', '{"name": "Hacked"}'::jsonb, null),
  null, 'a non-admin update matches no row (RLS)');
select throws_ok($$ select * from public.rate_limit_hit('x', 1, 60) $$, '42501', null,
  'a signed-in account cannot call rate_limit_hit');

-- -----------------------------------------------------------------------------
-- Anonymous visitor
-- -----------------------------------------------------------------------------
reset role;
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';
select throws_ok($$ select public.admin_save_tagged_item('places', null, '{}'::jsonb, null) $$, '42501', null,
  'anon cannot call admin_save_tagged_item');
select throws_ok($$ select * from public.rate_limits $$, '42501', null, 'anon cannot read rate_limits');
select throws_ok($$ select * from public.rate_limit_hit('x', 1, 60) $$, '42501', null, 'anon cannot call rate_limit_hit');

-- -----------------------------------------------------------------------------
-- Rate limiting (as service_role, like the API)
-- -----------------------------------------------------------------------------
reset role;
set local role service_role;
select is((select allowed from public.rate_limit_hit('test2:key', 2, 60)), true,  '1st hit allowed');
select is((select allowed from public.rate_limit_hit('test2:key', 2, 60)), true,  '2nd hit allowed');
select is((select allowed from public.rate_limit_hit('test2:key', 2, 60)), false, '3rd hit over the limit is refused');
-- (FROM-subquery, so the function runs once: BETWEEN would evaluate it twice)
select ok(r.retry_after_seconds between 1 and 60, 'a refusal says how long to wait')
from public.rate_limit_hit('test2:key', 2, 60) as r;
select is((select hits from public.rate_limits where key = 'test2:key'), 4, 'refused hits are still counted');

update public.rate_limits set reset_at = now() - interval '1 second' where key = 'test2:key';
select is((select allowed from public.rate_limit_hit('test2:key', 2, 60)), true, 'a new window starts after reset_at');
select is((select hits from public.rate_limits where key = 'test2:key'), 1, 'the new window counts from 1');

select throws_ok($$ select * from public.rate_limit_hit('k', 0, 60) $$, '22023', null, 'a max below 1 is refused');
select throws_ok($$ select * from public.rate_limit_hit(null, 1, 60) $$, '22023', null, 'a null key is refused');

select * from finish();
rollback;
