create table lq_private.request_limits (
  bucket text primary key,
  expires_at timestamptz not null,
  attempts integer not null check (attempts between 1 and 40)
);
create index request_limits_expiry on lq_private.request_limits (expires_at);
alter table lq_private.request_limits enable row level security;
revoke all on lq_private.request_limits from public, anon, authenticated;

create function public.consume_request_limit(p_bucket text)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  max_attempts integer;
  expiry timestamptz;
begin
  if p_bucket is null or p_bucket !~ '^(login-ip|login-account|grammar-user):[0-9a-f]{64}$' then
    raise exception 'Invalid rate limit bucket' using errcode = '22023';
  end if;
  max_attempts := case split_part(p_bucket, ':', 1)
    when 'login-ip' then 40 when 'login-account' then 8 else 5 end;

  insert into lq_private.request_limits as limits (bucket, expires_at, attempts)
  values (p_bucket, clock_timestamp() + interval '1 minute', 1)
  on conflict (bucket) do update
  set expires_at = case when limits.expires_at <= clock_timestamp()
        then clock_timestamp() + interval '1 minute' else limits.expires_at end,
      attempts = case when limits.expires_at <= clock_timestamp()
        then 1 else limits.attempts + 1 end
  where limits.expires_at <= clock_timestamp() or limits.attempts < max_attempts
  returning expires_at into expiry;

  if not found then
    select expires_at into expiry from lq_private.request_limits where bucket = p_bucket;
    return greatest(1, ceil(extract(epoch from expiry - clock_timestamp()))::integer);
  end if;

  delete from lq_private.request_limits where bucket in (
    select bucket from lq_private.request_limits
    where expires_at <= clock_timestamp() and bucket <> p_bucket
    order by expires_at limit 16 for update skip locked
  );
  return 0;
end;
$$;

revoke all on function public.consume_request_limit(text) from public, anon, authenticated;
grant execute on function public.consume_request_limit(text) to service_role;
