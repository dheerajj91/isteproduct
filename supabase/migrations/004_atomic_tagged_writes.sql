-- =============================================================================
-- Mumbai Local: atomic save of a place/event together with its categories
-- -----------------------------------------------------------------------------
-- Before: the API wrote the row, then deleted every category link, then
-- inserted the new links, as separate requests. A failure part-way could
-- leave a new place with no categories (while the API answered 500), or an
-- edited place with its old categories deleted and the new ones missing.
--
-- Now: POST/PATCH /api/admin/places|events call this one function, which runs
-- in a single transaction. Any error undoes everything it did.
--
-- SECURITY INVOKER: it runs with the caller's own rights, so Row Level
-- Security and grants apply exactly as before (only the admin can write).
-- Column names come from the API's validated field list, are checked against
-- the table here, and are quoted with %I; values are never put into the SQL
-- text (they are read from the jsonb argument with jsonb_populate_record).
-- =============================================================================

create function public.admin_save_tagged_item(
  p_table        text,     -- 'places' or 'events'
  p_id           uuid,     -- null = create a new row; otherwise update this row
  p_values       jsonb,    -- column -> value, already validated by the API
  p_category_ids uuid[]    -- null = leave categories unchanged; [] = remove all
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_junction text;
  v_fk       text;
  v_cols     text[];
  v_id       uuid;
begin
  case p_table
    when 'places' then v_junction := 'place_categories'; v_fk := 'place_id';
    when 'events' then v_junction := 'event_categories'; v_fk := 'event_id';
    else raise exception 'admin_save_tagged_item: unsupported table %', p_table using errcode = '22023';
  end case;

  p_values := coalesce(p_values, '{}'::jsonb);
  if jsonb_typeof(p_values) <> 'object' then
    raise exception 'admin_save_tagged_item: p_values must be an object' using errcode = '22023';
  end if;

  -- Every key must be a real, writable column of the table.
  select coalesce(array_agg(k order by k), '{}') into v_cols from jsonb_object_keys(p_values) as k;
  if exists (
    select 1 from unnest(v_cols) as k
    where k in ('id', 'created_at', 'updated_at')
       or not exists (
         select 1 from pg_catalog.pg_attribute a
         where a.attrelid = format('public.%I', p_table)::regclass
           and a.attname = k and a.attnum > 0 and not a.attisdropped
       )
  ) then
    raise exception 'admin_save_tagged_item: unknown or read-only column' using errcode = '42703';
  end if;

  if p_id is null then
    if cardinality(v_cols) = 0 then
      raise exception 'admin_save_tagged_item: nothing to create' using errcode = '22023';
    end if;
    execute format(
      'insert into public.%1$I (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I, $1) returning id',
      p_table,
      (select string_agg(format('%I', c), ', ') from unnest(v_cols) as c)
    ) into v_id using p_values;
  elsif cardinality(v_cols) > 0 then
    execute format(
      'update public.%1$I t set %2$s from jsonb_populate_record(null::public.%1$I, $1) r where t.id = $2 returning t.id',
      p_table,
      (select string_agg(format('%1$I = r.%1$I', c), ', ') from unnest(v_cols) as c)
    ) into v_id using p_values, p_id;
  else
    -- Only the categories change: lock the row so a parallel delete waits.
    execute format('select id from public.%I where id = $1 for update', p_table) into v_id using p_id;
  end if;

  -- Not found (or hidden by RLS): change nothing, report null.
  if v_id is null then
    return null;
  end if;

  if p_category_ids is not null then
    execute format('delete from public.%I where %I = $1', v_junction, v_fk) using v_id;
    execute format(
      'insert into public.%I (%I, category_id) select $1, c from (select distinct unnest($2) as c) s',
      v_junction, v_fk
    ) using v_id, p_category_ids;
  end if;

  return v_id;
end;
$$;

comment on function public.admin_save_tagged_item(text, uuid, jsonb, uuid[]) is
  'Creates or updates a place/event and replaces its categories in one transaction. Runs as the caller (RLS applies).';

revoke all on function public.admin_save_tagged_item(text, uuid, jsonb, uuid[]) from public, anon;
grant execute on function public.admin_save_tagged_item(text, uuid, jsonb, uuid[]) to authenticated;

notify pgrst, 'reload schema';
