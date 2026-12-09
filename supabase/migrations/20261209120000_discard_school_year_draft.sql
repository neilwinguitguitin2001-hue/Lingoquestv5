create or replace function public.discard_school_year_draft(p_draft uuid, p_revision integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  school_row lq_private.schools%rowtype;
  discarded lq_private.school_year_rollovers%rowtype;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance', 0));
  select * into school_row
  from lq_private.schools s where s.name = lq_private.principal_school(auth.uid());
  if auth.uid() is null or school_row.id is null then
    raise exception 'School principal access required' using errcode = '42501';
  end if;

  delete from lq_private.school_year_rollovers r
  where r.id = p_draft and r.school_id = school_row.id
    and r.revision = p_revision and r.activated_at is null
  returning r.* into discarded;
  if not found then
    raise exception 'The draft changed or is no longer available. Refresh the roster before discarding.';
  end if;

  insert into lq_private.school_governance_audit(school_id, actor_id, action, note)
  values (school_row.id, auth.uid(), 'school_year_draft_discarded',
    pg_catalog.format('%s–%s · %s classes · %s placements', discarded.start_year,
      discarded.start_year + 1, pg_catalog.jsonb_array_length(discarded.classes),
      pg_catalog.jsonb_array_length(discarded.placements)));
end;
$$;

revoke all on function public.discard_school_year_draft(uuid, integer) from public, anon, authenticated;
grant execute on function public.discard_school_year_draft(uuid, integer) to authenticated;
