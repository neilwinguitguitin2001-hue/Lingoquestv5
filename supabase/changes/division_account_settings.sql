begin;

create or replace function public.staff_account_settings()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare assigned_name text := lq_private.principal_school(auth.uid());
  division boolean := coalesce(lq_private.is_division_admin(auth.uid()),false);
begin
  if not division and assigned_name is null and not exists (
    select 1 from public.profiles where id=auth.uid() and role='teacher' and status='approved'
  ) then raise exception 'Staff account access required' using errcode='42501'; end if;
  return (
    select jsonb_build_object('display_name',p.display_name,'username',p.username,'school',coalesce(assigned_name,p.school_name,''),'department',p.profile_data->>'department','class_code',p.class_code,
      'status',p.status,'employee_id',p.profile_data->>'employeeId',
      'contact_number',p.profile_data->>'contactNumber','email',u.email,
      'email_verified',u.email_confirmed_at is not null,'pending_email',nullif(u.email_change,''),
      'authenticators',case when division then coalesce((
        select jsonb_agg(jsonb_build_object('id',f.id,'name',coalesce(nullif(f.friendly_name,''),'Authenticator')) order by f.created_at)
        from auth.mfa_factors f where f.user_id=p.id and f.factor_type='totp' and f.status='verified'
      ),'[]'::jsonb) else '[]'::jsonb end,
      'requests',coalesce((
        select jsonb_agg(to_jsonb(r) order by r.requested_at desc) from (
          select q.id,q.field,q.requested_at,q.response,q.responded_at
          from lq_private.principal_correction_requests q join lq_private.schools s on s.id=q.school_id
          where q.principal_id=p.id and s.name=assigned_name order by q.requested_at desc limit 10
        ) r
      ),'[]'::jsonb))
    from public.profiles p join auth.users u on u.id=p.id where p.id=auth.uid()
  );
end $$;

create or replace function public.staff_update_profile(p_display_name text,p_contact_number text,p_department text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare display_name_clean text := btrim(coalesce(p_display_name,''));
  contact_clean text := btrim(coalesce(p_contact_number,''));
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  perform public.staff_account_settings();
  if length(display_name_clean) not between 2 and 120
    or length(coalesce(p_department,''))>120 or contact_clean !~ '^([+]?[0-9]{7,15})?$' then
    raise exception 'Enter a valid display name and phone number';
  end if;
  update public.profiles set display_name=display_name_clean,updated_at=now(),
    profile_data=case when role='admin' and exists(select 1 from lq_private.division_admins d where d.account_id=profiles.id)
      then profile_data else (coalesce(profile_data,'{}')-'contactNumber')||
      case when contact_clean<>'' then jsonb_build_object('contactNumber',contact_clean) else '{}'::jsonb end ||
      case when role='teacher' and p_department is not null then jsonb_build_object('department',btrim(p_department)) else '{}'::jsonb end end
  where id=auth.uid();
  return public.staff_account_settings();
end $$;

-- Auth changes the canonical email after its confirmation flow. Keep username
-- sign-in and the profile directory synchronized in the same transaction.
create or replace function lq_private.sync_principal_confirmed_email()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.email is not null and new.email_confirmed_at is not null
     and new.email is distinct from old.email then
    update public.profiles set email=lower(new.email),updated_at=now()
    where id=new.id and (role='teacher' or (role='admin' and (profile_data->>'adminLevel'='principal-applicant'
      or exists(select 1 from lq_private.division_admins d where d.account_id=new.id))));
  end if;
  return new;
end $$;
revoke all on function lq_private.sync_principal_confirmed_email() from public,anon,authenticated;

commit;
