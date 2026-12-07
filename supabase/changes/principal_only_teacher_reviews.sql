begin;

-- Keep the existing function signature for the registration queue and review RPC.
-- Older unreviewed records follow the same school assignment as new registrations.
create or replace function lq_private.can_review_school_teacher(p_user uuid,p_school text,p_requires_principal boolean)
returns boolean language sql stable security definer set search_path='' as $$
  select coalesce(lq_private.principal_school(p_user)=p_school,false);
$$;

revoke all on function lq_private.can_review_school_teacher(uuid,text,boolean) from public,anon,authenticated;

commit;
