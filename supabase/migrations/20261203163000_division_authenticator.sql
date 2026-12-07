-- Existing administrators can enroll before the second factor is required.
-- Auth verifies the factor and issues the signed assurance claim.
create or replace function lq_private.is_division_admin(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from lq_private.division_admins a
    join public.profiles p on p.id = a.account_id
    where p.id = p_user and p.role = 'admin' and p.status = 'approved'
      and (
        not exists (
          select 1 from auth.mfa_factors f where f.user_id = p_user and f.factor_type = 'totp' and f.status = 'verified'
        )
        or (p_user = auth.uid() and auth.jwt()->>'aal' = 'aal2')
      )
  );
$$;
