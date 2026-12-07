-- Apply after school_governance.sql.
begin;

create table if not exists lq_private.principal_correction_requests (
  id uuid primary key default gen_random_uuid(),
  principal_id uuid not null references public.profiles(id),
  school_id uuid not null references lq_private.schools(id),
  field text not null check (field in ('employee_id','school_assignment')),
  details text not null check (length(details) between 5 and 500),
  requested_at timestamptz not null default now(),
  response text,
  responded_at timestamptz,
  responded_by uuid references public.profiles(id)
);

create unique index if not exists principal_correction_one_open
  on lq_private.principal_correction_requests(principal_id,school_id,field) where responded_at is null;
alter table lq_private.principal_correction_requests enable row level security;
revoke all on lq_private.principal_correction_requests from public,anon,authenticated;

create or replace function public.staff_account_settings()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare assigned_name text := lq_private.principal_school(auth.uid());
begin
  if assigned_name is null and not exists (
    select 1 from public.profiles where id=auth.uid() and role='teacher' and status='approved'
  ) then raise exception 'Staff account access required' using errcode='42501'; end if;
  return (
    select jsonb_build_object('display_name',p.display_name,'username',p.username,'school',coalesce(assigned_name,p.school_name,''),'department',p.profile_data->>'department','class_code',p.class_code,
      'status',p.status,'employee_id',p.profile_data->>'employeeId',
      'contact_number',p.profile_data->>'contactNumber','email',u.email,
      'email_verified',u.email_confirmed_at is not null,'pending_email',nullif(u.email_change,''),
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
    profile_data=(coalesce(profile_data,'{}')-'contactNumber')||
      case when contact_clean<>'' then jsonb_build_object('contactNumber',contact_clean) else '{}'::jsonb end ||
      case when role='teacher' and p_department is not null then jsonb_build_object('department',btrim(p_department)) else '{}'::jsonb end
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
    where id=new.id and (role='teacher' or (role='admin' and profile_data->>'adminLevel'='principal-applicant'));
  end if;
  return new;
end $$;
revoke all on function lq_private.sync_principal_confirmed_email() from public,anon,authenticated;
drop trigger if exists lq_sync_principal_confirmed_email on auth.users;
create trigger lq_sync_principal_confirmed_email after update of email on auth.users
  for each row execute function lq_private.sync_principal_confirmed_email();

create or replace function public.principal_submit_correction(p_field text,p_details text)
returns void language plpgsql security definer set search_path='' as $$
declare assigned_name text;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  assigned_name:=lq_private.principal_school(auth.uid());
  if assigned_name is null then raise exception 'Principal access required' using errcode='42501'; end if;
  if p_field is null or p_field not in ('employee_id','school_assignment')
     or length(btrim(coalesce(p_details,''))) not between 5 and 500 then
    raise exception 'Enter the correction details';
  end if;
  insert into lq_private.principal_correction_requests(principal_id,school_id,field,details)
  select auth.uid(),s.id,p_field,btrim(p_details) from lq_private.schools s where s.name=assigned_name
  on conflict(principal_id,school_id,field) where responded_at is null do nothing;
  if not found then raise exception 'A request for this detail is already pending'; end if;
end $$;

create or replace function public.division_principal_corrections()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if not lq_private.is_division_admin(auth.uid()) then raise exception 'Division access required' using errcode='42501'; end if;
  return coalesce((
    select jsonb_agg(to_jsonb(r) order by r.requested_at) from (
      select q.id,q.field,q.details,q.requested_at,s.name school,p.display_name principal
      from lq_private.principal_correction_requests q
      join lq_private.schools s on s.id=q.school_id join public.profiles p on p.id=q.principal_id
      where q.responded_at is null order by q.requested_at limit 50
    ) r
  ),'[]'::jsonb);
end $$;

create or replace function public.division_respond_principal_correction(p_request uuid,p_response text,p_employee_id text default null)
returns void language plpgsql security definer set search_path='' as $$
declare request lq_private.principal_correction_requests;
  employee_clean text := nullif(btrim(p_employee_id),'');
begin
  if not lq_private.is_division_admin(auth.uid()) then raise exception 'Division access required' using errcode='42501'; end if;
  if length(btrim(coalesce(p_response,''))) not between 5 and 500 or length(employee_clean)>80 then
    raise exception 'Enter a response and a valid employee ID';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  select * into request from lq_private.principal_correction_requests q where q.id=p_request and q.responded_at is null for update;
  if request.id is null then raise exception 'The request has already been handled'; end if;
  if employee_clean is not null then
    if request.field<>'employee_id' or not exists (
      select 1 from lq_private.school_principals a where a.account_id=request.principal_id and a.school_id=request.school_id
    ) then raise exception 'The employee record is unavailable for this request'; end if;
    update public.profiles set profile_data=coalesce(profile_data,'{}')||jsonb_build_object('employeeId',employee_clean),
      updated_at=now() where id=request.principal_id;
  end if;
  update lq_private.principal_correction_requests set response=btrim(p_response),responded_at=now(),responded_by=auth.uid()
  where id=request.id;
end $$;

create or replace function public.principal_teacher_history(p_query text default '',p_outcome text default 'all',p_page integer default 0)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare assigned_name text := lq_private.principal_school(auth.uid());
  name_query text := lower(btrim(coalesce(p_query,'')));
begin
  if assigned_name is null then raise exception 'Principal access required' using errcode='42501'; end if;
  if length(name_query)>120 or p_outcome is null or p_outcome not in ('all','approved','declined')
     or p_page is null or p_page not between 0 and 400 then raise exception 'Invalid history filters'; end if;
  return (
    with matches as (
      select a.id,p.display_name teacher_name,a.action,a.occurred_at,a.note
      from lq_private.school_governance_audit a join lq_private.schools s on s.id=a.school_id
      join public.profiles p on p.id=a.subject_id and p.role='teacher' and p.school_name=s.name
      where s.name=assigned_name and a.action in ('teacher_approved','teacher_rejected')
        and (p_outcome='all' or a.action=case p_outcome when 'approved' then 'teacher_approved' else 'teacher_rejected' end)
        and (name_query='' or strpos(lower(p.display_name),name_query)>0)
    ), page as (
      select * from matches order by id desc limit 25 offset p_page*25
    ) select jsonb_build_object('total',(select count(*) from matches),
      'entries',coalesce((select jsonb_agg(to_jsonb(page) order by id desc) from page),'[]'::jsonb))
  );
end $$;

revoke all on function public.staff_account_settings(),public.staff_update_profile(text,text,text),
  public.principal_submit_correction(text,text),public.division_principal_corrections(),
  public.division_respond_principal_correction(uuid,text,text),public.principal_teacher_history(text,text,integer)
  from public,anon,authenticated;
grant execute on function public.staff_account_settings(),public.staff_update_profile(text,text,text),
  public.principal_submit_correction(text,text),public.division_principal_corrections(),
  public.division_respond_principal_correction(uuid,text,text),public.principal_teacher_history(text,text,integer)
  to authenticated;

commit;
