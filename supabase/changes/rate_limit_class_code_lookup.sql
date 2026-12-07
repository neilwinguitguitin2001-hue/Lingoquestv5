-- Install before deploying the server endpoint.
create table lq_private.class_code_lookup_limits (
  caller_key text primary key,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  misses integer not null default 0
);
create index class_code_lookup_limits_expiry
  on lq_private.class_code_lookup_limits (expires_at);
alter table lq_private.class_code_lookup_limits enable row level security;
revoke all on lq_private.class_code_lookup_limits from public, anon, authenticated;

create function public.check_class_code(p_code text, p_caller text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  checked_at timestamptz := clock_timestamp();
  bucket lq_private.class_code_lookup_limits%rowtype;
  choices jsonb;
begin
  if p_code is null or length(btrim(p_code)) not between 4 and 40
    or p_caller is null or p_caller !~ '^[0-9a-f]{64}$'
  then raise exception 'Invalid class-code lookup' using errcode='22023'; end if;

  -- Serialize concurrent requests from the same caller across server instances.
  insert into lq_private.class_code_lookup_limits (caller_key,expires_at)
  values (p_caller,checked_at+interval '5 minutes')
  on conflict (caller_key) do nothing;
  select * into strict bucket from lq_private.class_code_lookup_limits b
    where b.caller_key=p_caller for update;
  checked_at := clock_timestamp();

  if bucket.expires_at<=checked_at then
    bucket.expires_at := checked_at+interval '5 minutes';
    bucket.attempts := 0;
    bucket.misses := 0;
  end if;
  if bucket.misses>=20 or bucket.attempts>=120 then
    return jsonb_build_object('retryAfter',greatest(1,ceil(extract(epoch from bucket.expires_at-checked_at))::int));
  end if;

  choices := public.class_code_enrollment(p_code);
  update lq_private.class_code_lookup_limits b
    set attempts=bucket.attempts+1,
        misses=bucket.misses+case when choices is null then 1 else 0 end,
        expires_at=bucket.expires_at
    where b.caller_key=p_caller;

  -- Clean up in bounded batches. Skip active buckets held by another request.
  if bucket.attempts=0 then
    delete from lq_private.class_code_lookup_limits b where b.caller_key in (
      select expired.caller_key from lq_private.class_code_lookup_limits expired
      where expired.expires_at<=checked_at and expired.caller_key<>p_caller
      order by expired.expires_at limit 32 for update skip locked
    );
  end if;

  return jsonb_build_object('choices',choices);
end $$;
revoke all on function public.check_class_code(text,text) from public, anon, authenticated;
grant execute on function public.check_class_code(text,text) to service_role;
