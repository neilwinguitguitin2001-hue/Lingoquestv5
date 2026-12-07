-- Keep earlier sign-up and acknowledgement clients working during rollout.
begin;

CREATE OR REPLACE FUNCTION public.privacy_notice_status(p_version text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if p_version is null or p_version not in ('2026-11-09-preview-1','2026-12-01-review-2') then raise exception 'Invalid notice version'; end if;
 if not exists (
   select 1 from public.profiles p
   where p.id=auth.uid() and (
     p.status='approved' or (
       p.status='pending' and (p.role in ('teacher','student') or (p.role='admin' and p.profile_data->>'adminLevel'='principal-applicant'))
       and exists(select 1 from auth.users u where u.id=p.id and u.email_confirmed_at is not null)
     )
   )
 ) then
   raise exception 'Confirmed applicant or approved account required' using errcode='42501';
 end if;
 return jsonb_build_object('acknowledged',exists(select 1 from lq_private.notice_acknowledgements where user_id=auth.uid() and notice_version=p_version));
end $function$;
revoke all on function public.privacy_notice_status(text) from public, anon, authenticated;
grant execute on function public.privacy_notice_status(text) to authenticated;

CREATE OR REPLACE FUNCTION public.privacy_acknowledge_notice(p_version text, p_terms boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if not exists (
   select 1 from public.profiles p
   where p.id=auth.uid() and (
     p.status='approved' or (
       p.status='pending' and (p.role in ('teacher','student') or (p.role='admin' and p.profile_data->>'adminLevel'='principal-applicant'))
       and exists(select 1 from auth.users u where u.id=p.id and u.email_confirmed_at is not null)
     )
   )
 ) then
   raise exception 'Confirmed applicant or approved account required' using errcode='42501';
 end if;
 if (p_version is null or p_version not in ('2026-11-09-preview-1','2026-12-01-review-2')) or p_terms is null then raise exception 'Invalid notice version'; end if;
 insert into lq_private.notice_acknowledgements(user_id,notice_version,terms_accepted_at)
 values(auth.uid(),p_version,case when p_terms then now() else null end)
 on conflict(user_id,notice_version) do update set terms_accepted_at=coalesce(lq_private.notice_acknowledgements.terms_accepted_at,excluded.terms_accepted_at);
 return jsonb_build_object('acknowledged',true);
end $function$;

CREATE OR REPLACE FUNCTION lq_private.create_registration_profile()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  form jsonb := new.raw_user_meta_data->'lingoquest_registration';
  kind text := form->>'role';
  applicant_name text := btrim(coalesce(form->>'name',''));
  account_name text := lower(btrim(coalesce(form->>'username','')));
  school_name text := btrim(coalesce(form->>'schoolName',''));
  code text := upper(btrim(coalesce(form->>'classCode','')));
  student_lrn text := form->>'lrn';
  employee_id text := btrim(coalesce(form->>'employeeId',''));
  grade integer;
  teacher uuid;
begin
  if form is null then return new; end if;
  if kind is null or kind not in ('teacher','student','principal')
     or length(applicant_name) not between 2 and 120
     or length(account_name) not between 2 and 80
     or account_name ~ '[@[:space:]]' or account_name ~ '^[0-9]{12}$'
     or length(school_name) not between 2 and 180
     or new.email is null or coalesce(form->>'noticeVersion','') not in ('2026-11-09-preview-1','2026-12-01-review-2')
     or jsonb_typeof(form->'termsAccepted') is distinct from 'boolean' then
    raise exception 'Invalid registration details';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-username:'||account_name,0));
  if exists(select 1 from public.profiles p where lower(p.username)=account_name) then
    raise exception 'Username unavailable';
  end if;
  if kind in ('teacher','principal') and not exists(select 1 from lq_private.schools s where s.name=school_name) then
    raise exception 'Choose a school from the directory';
  end if;
  if kind in ('teacher','principal') then
    if length(employee_id) not between 1 and 80 then raise exception 'Invalid employee ID'; end if;
    code := case when kind='teacher' then lq_private.allocate_class_code() end;
  else
    if student_lrn is null or student_lrn !~ '^[0-9]{12}$'
       or coalesce(form->>'gradeLevel','') !~ '^(7|8|9|10)$'
       or length(coalesce(form->>'section',''))>80
       or length(code) not between 4 and 40 then
      raise exception 'Invalid student details';
    end if;
    grade := (form->>'gradeLevel')::integer;
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-lrn:'||student_lrn,0));
    if exists(select 1 from public.profiles p where p.role='student' and p.lrn=student_lrn) then
      raise exception 'Learner number unavailable';
    end if;
    select p.id into strict teacher from public.profiles p
      where p.role='teacher' and p.status='approved' and upper(p.class_code)=code
      for share;
  end if;

  if form ? 'firstName' or form ? 'lastName' then
    if length(btrim(coalesce(form->>'firstName',''))) not between 1 and 50
       or length(btrim(coalesce(form->>'lastName',''))) not between 1 and 50
       or length(btrim(coalesce(form->>'middleName',''))) > 50
       or coalesce(form->>'contactNumber','') !~ '^([+]?[0-9]{7,15})?$' then
      raise exception 'Invalid name or contact details';
    end if;
    applicant_name := concat_ws(' ',btrim(form->>'firstName'),nullif(btrim(form->>'middleName'),''),btrim(form->>'lastName'));
    if length(applicant_name)>120 then raise exception 'Invalid registration details'; end if;
  end if;

  insert into public.profiles(id,email,display_name,role,status,grade_level,school,school_name,
    section,lrn,learner_id,class_code,teacher_id,username,profile_data)
  values(new.id,lower(new.email),applicant_name,case when kind='principal' then 'admin' else kind end,'pending',grade,school_name,school_name,
    case when kind='student' then form->>'section' end,
    case when kind='student' then student_lrn end,case when kind='student' then student_lrn end,
    code,teacher::text,account_name,
    case when kind='teacher' then jsonb_build_object('employeeId',employee_id,'department',school_name||' - English Department',
        'registrationReviewer','school-principal')
      when kind='principal' then jsonb_build_object('employeeId',employee_id,'adminLevel','principal-applicant')
      else '{}'::jsonb end ||
    jsonb_strip_nulls(jsonb_build_object(
      'firstName',nullif(btrim(form->>'firstName'),''),
      'lastName',nullif(btrim(form->>'lastName'),''),
      'middleName',nullif(btrim(form->>'middleName'),''),
      'contactNumber',nullif(btrim(form->>'contactNumber'),'')
    )));
  if form->'termsAccepted' = 'true'::jsonb then
    insert into lq_private.notice_acknowledgements(user_id,notice_version,terms_accepted_at)
    values(new.id,form->>'noticeVersion',now());
  end if;
  return new;
end $function$;

notify pgrst, 'reload schema';
commit;
