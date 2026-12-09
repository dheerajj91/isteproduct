-- =============================================================================
-- Mumbai Local: shared rate-limit store
-- -----------------------------------------------------------------------------
-- Replaces the per-process memory counters used by POST /api/admin/login and
-- POST /api/enquiries. Every server instance (including serverless functions)
-- now shares one set of counters, and they survive restarts.
--
-- Access: the SERVER ONLY. Visitors and signed-in users have no privileges on
-- the table or the function; the Next.js API calls them with the service role
-- (src/lib/api/rate-limit.ts). RLS is enabled with no policies, so even a
-- future accidental grant would expose no rows.
--
-- Keys contain no personal data: an IP address (or an IPv6 /64 prefix), or a
-- SHA-256 hash of an email address. See src/lib/api/rate-limit-keys.ts.
-- =============================================================================

create table public.rate_limits (
  key       text primary key check (char_length(key) between 1 and 200),
  hits      integer not null check (hits >= 1),
  reset_at  timestamptz not null
);
comment on table public.rate_limits is
  'Fixed-window rate-limit counters for the server API. Service role only.';

create index rate_limits_reset_at_idx on public.rate_limits (reset_at);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from public, anon, authenticated;
grant select, insert, update, delete on public.rate_limits to service_role;

-- Counts one request for `p_key` and says whether it is allowed.
-- Atomic: concurrent requests cannot both slip under the limit, because the
-- upsert takes a row lock and the decision uses the value it wrote.
create function public.rate_limit_hit(p_key text, p_max integer, p_window_seconds integer)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_hits     integer;
  v_reset_at timestamptz;
begin
  if p_key is null or p_max is null or p_max < 1 or p_window_seconds is null or p_window_seconds < 1 then
    raise exception 'rate_limit_hit: invalid arguments' using errcode = '22023';
  end if;

  insert into public.rate_limits as r (key, hits, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update set
    hits     = case when r.reset_at <= now() then 1 else least(r.hits + 1, 1000000) end,
    reset_at = case when r.reset_at <= now() then excluded.reset_at else r.reset_at end
  returning r.hits, r.reset_at into v_hits, v_reset_at;

  allowed := v_hits <= p_max;
  retry_after_seconds := case
    when allowed then 0
    else greatest(1, ceil(extract(epoch from (v_reset_at - now())))::integer)
  end;

  -- Occasionally drop long-expired counters so the table stays small.
  if random() < 0.01 then
    delete from public.rate_limits where reset_at < now() - interval '1 day';
  end if;

  return next;
end;
$$;

revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;

-- Make the new table and function visible to the Data API straight away.
notify pgrst, 'reload schema';
