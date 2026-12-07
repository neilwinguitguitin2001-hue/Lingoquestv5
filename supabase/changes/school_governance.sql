-- School assignments are server-owned. A principal can act at one approved school.
begin;

create table if not exists lq_private.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  approved boolean not null default false
);
create table if not exists lq_private.division_admins (
  account_id uuid primary key references public.profiles(id) on delete cascade
);
create table if not exists lq_private.school_principals (
  account_id uuid primary key references public.profiles(id) on delete cascade,
  school_id uuid not null unique references lq_private.schools(id)
);
create table if not exists lq_private.school_governance_audit (
  id bigint generated always as identity primary key,
  school_id uuid references lq_private.schools(id),
  actor_id uuid not null,
  subject_id uuid,
  action text not null,
  note text,
  occurred_at timestamptz not null default now()
);
alter table lq_private.schools enable row level security;
alter table lq_private.division_admins enable row level security;
alter table lq_private.school_principals enable row level security;
alter table lq_private.school_governance_audit enable row level security;
revoke all on lq_private.schools,lq_private.division_admins,lq_private.school_principals,lq_private.school_governance_audit
  from public,anon,authenticated;

-- Preserve verified existing division administrators whose metadata was written by trusted staff.
insert into lq_private.division_admins(account_id)
select id from public.profiles
where role='admin' and status='approved' and profile_data->>'adminLevel'='main'
  and profile_data->'isMainAdmin'='true'::jsonb
on conflict do nothing;

insert into lq_private.schools(name) values
  ('Alegria Integrated School'),
  ('Aliwagwag Integrated School'),
  ('Badas National High School'),
  ('Bagumbayan Agro-Industrial High School'),
  ('Bantay Integrated School'),
  ('Bantulinao Integrated School'),
  ('Baugo Integrated School'),
  ('Binaton Integrated School'),
  ('Binondo Integrated School'),
  ('Bobon National High School'),
  ('Bugakan Integrated School'),
  ('Buso National High School'),
  ('Butay Integrated School'),
  ('Caatijan National High School'),
  ('Cabuaya Integrated School'),
  ('Calapagan National High School'),
  ('Caraga National High School'),
  ('Cateel National Agricultural High School'),
  ('Cateel Vocational High School'),
  ('Christian Life School of Davao Or. Inc.'),
  ('City of Mati National High School'),
  ('Colmenares Learning Center, Inc.'),
  ('Concepcion Integrated School'),
  ('Coog Integrated School'),
  ('Corporacion National High School'),
  ('Crispin E. Rojas National High School'),
  ('Culian Integrated School'),
  ('Davao Christian Learning Center, Baganga Branch, Inc.'),
  ('Davao Oriental Academy'),
  ('Davao Oriental Regional Science High School'),
  ('Dawan National High School'),
  ('Del Pilar National High School'),
  ('Don Enrique Lopez National High School'),
  ('Don Mariano Marcos National High School'),
  ('Don Salvador Lopez National High School'),
  ('Donguila-Pacres National High School'),
  ('Doña Rosa Garcia Rabat Memorial National High School'),
  ('Dr. Beato C. Macayra National High School'),
  ('Eastern Davao Academy, Inc.'),
  ('Ernesto D. Violan National High School'),
  ('Evaristo Moralizon National Vocational High School'),
  ('Felix Olea Integrated School'),
  ('Francisco E. Lahora Sr. Integrated School'),
  ('Immaculate Heart of Mary Academy'),
  ('Jose Antop Sr. San Isidro Integrated School'),
  ('Jose Bitac Integrated School'),
  ('Jose P. Laurel Integrated School'),
  ('Lamiawan Integrated School'),
  ('Lanca Integrated School'),
  ('Lavigan National High School'),
  ('Lawigan National High School'),
  ('Leandro G. Japos National High School'),
  ('Libudon National High School'),
  ('Licop Integrated School'),
  ('Limot Integrated School'),
  ('Luban Integrated School'),
  ('Lucatan Integrated School'),
  ('Lupon National Comprehensive High School'),
  ('Lupon Vocational High School'),
  ('Luzon National High School'),
  ('Lyceum of Lupon Davao Oriental, Inc.'),
  ('Mabasa Integrated School'),
  ('Macambol National High School'),
  ('Macangao Agricultural Vocational High School'),
  ('Magdug National High School'),
  ('Magsayap Integrated School'),
  ('Manay National High School'),
  ('Manikling National High School'),
  ('Manuel S. Nasser Sr. National High School'),
  ('Maputi National High School'),
  ('Maragatas Integrated School'),
  ('Marayag National High School'),
  ('Maryknoll Academy of Cateel'),
  ('Maryknoll High School of Lambajon'),
  ('Maryknoll High School of Sigaboy'),
  ('Maryknoll School of Lupon'),
  ('Maryknoll School of Manay, Inc.'),
  ('Mati National Comprehensive High School'),
  ('Mati Polytechnic College'),
  ('Mati School of Arts and Trades'),
  ('Matiao National High School'),
  ('Maylaya Integrated School'),
  ('Mayo National High School'),
  ('Mc Arthur S. Madani Integrated School'),
  ('Modesto T. Veroy Sr. Integrated School'),
  ('Nangan National High School'),
  ('Old Macopa National High School'),
  ('Oregon Integrated School'),
  ('Ostrom Faith Academy'),
  ('Paglusngan Integrated School'),
  ('Pantuyan National High School'),
  ('Paulina Gambong Abayon National High School'),
  ('Potenciano A. Mabanding Integrated School'),
  ('Pundaguitan National High School'),
  ('Puntalinao National High School'),
  ('San Antonio National High School'),
  ('San Isidro Integrated School'),
  ('San Isidro National High School'),
  ('San Lorenzo Integrated School'),
  ('San Luis National High School'),
  ('San Miguel Integrated School'),
  ('San Pedro Integrated School'),
  ('San Rafael Integrated School'),
  ('Sangab National High School'),
  ('Sanghay National High School'),
  ('Santiago National High School'),
  ('Sigaboy Agricultural Vocational High School'),
  ('Simulao Integrated School'),
  ('Spur 2 Integrated School'),
  ('St. Mary''s Academy of Caraga'),
  ('St. Mary''s College of Baganga'),
  ('Sto. Niño School of Mati, Inc.'),
  ('Sunbeam Christian School of Mati, Inc.'),
  ('Surop National High School'),
  ('Tagbinonga Integrated School'),
  ('Tagboa Agricultural Vocational High School'),
  ('Tagugpo National High School'),
  ('Taguibo Agricultural Vocational High School'),
  ('Talisay National High School'),
  ('Tamban National High School'),
  ('Taocanga Integrated School'),
  ('Tarragona National High School'),
  ('Taytayan Integrated School'),
  ('Tibanban National High School'),
  ('Tiblawan National High School'),
  ('Tubaon National High School')
on conflict(name) do nothing;

create or replace function lq_private.is_division_admin(p_user uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists (
  select 1 from lq_private.division_admins a join public.profiles p on p.id=a.account_id
  where p.id=p_user and p.role='admin' and p.status='approved'
 );
$$;

create or replace function lq_private.principal_school(p_user uuid)
returns text language sql stable security definer set search_path='' as $$
 select s.name from lq_private.school_principals a
 join lq_private.schools s on s.id=a.school_id
 join public.profiles p on p.id=a.account_id
 where p.id=p_user and p.role='admin' and p.status='approved' and s.approved;
$$;

create or replace function lq_private.student_in_school(p_student uuid,p_school text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists (
   select 1 from lq_private.teacher_assignments a
   join public.profiles t on t.id=a.teacher_id
   join public.profiles p on p.id=a.student_id
   where a.student_id=p_student and p.role='student' and p.status='approved'
     and t.role='teacher' and t.status='approved' and t.school_name=p_school
 );
$$;

create or replace function lq_private.can_review_school_teacher(p_user uuid,p_school text,p_requires_principal boolean)
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(lq_private.principal_school(p_user)=p_school,false) or (
   lq_private.is_division_admin(p_user) and not coalesce(p_requires_principal,false)
   and not exists (
     select 1 from lq_private.school_principals a join lq_private.schools s on a.school_id=s.id
     join public.profiles p on p.id=a.account_id
     where s.name=p_school and s.approved and p.role='admin' and p.status='approved'
   )
 );
$$;

revoke all on function lq_private.is_division_admin(uuid),lq_private.principal_school(uuid),
  lq_private.student_in_school(uuid,text),lq_private.can_review_school_teacher(uuid,text,boolean)
  from public,anon,authenticated;

create or replace function public.school_governance_dashboard()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare assigned_name text := lq_private.principal_school(auth.uid());
begin
 if lq_private.is_division_admin(auth.uid()) then
  return jsonb_build_object('role','division','schools',coalesce((
   select jsonb_agg(jsonb_build_object(
    'id',s.id,'name',s.name,'approved',s.approved,'principalId',sp.account_id,'principalName',p.display_name
   ) order by s.name)
   from lq_private.schools s left join lq_private.school_principals sp on sp.school_id=s.id
   left join public.profiles p on p.id=sp.account_id
  ),'[]'::jsonb),'applications',coalesce((
   select jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,'email',p.email,
    'employeeId',p.profile_data->>'employeeId','school',p.school_name,
    'confirmed',u.email_confirmed_at is not null
   ) order by p.created_at)
   from public.profiles p join auth.users u on u.id=p.id
   where p.role='admin' and p.status='pending' and p.profile_data->>'adminLevel'='principal-applicant'
  ),'[]'::jsonb),'audit',coalesce((
   select jsonb_agg(to_jsonb(e) order by e.occurred_at desc) from (
    select a.id,s.name school,a.action,a.note,a.occurred_at,p.display_name actor
    from lq_private.school_governance_audit a left join lq_private.schools s on s.id=a.school_id
    left join public.profiles p on p.id=a.actor_id order by a.id desc limit 30
   ) e
  ),'[]'::jsonb));
 end if;
 if assigned_name is null then
  if exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin') then
   return jsonb_build_object('role','unassigned');
  end if;
  raise exception 'School staff access required' using errcode='42501';
 end if;
 return jsonb_build_object('role','principal','school',assigned_name,'staff',coalesce((
  select jsonb_agg(jsonb_build_object(
    'id',t.id,'name',t.display_name,'email',t.email,'status',t.status,
    'classes',(select coalesce(jsonb_agg(to_jsonb(c) order by c.grade,c.section),'[]'::jsonb) from (
       select p.grade_level grade,coalesce(p.section,'') section,count(*) learners
       from lq_private.teacher_assignments a join public.profiles p on p.id=a.student_id
       where a.teacher_id=t.id and p.role='student' and p.status='approved' and t.status='approved'
       group by p.grade_level,p.section
    ) c)
  ) order by t.display_name)
  from public.profiles t where t.role='teacher' and t.school_name=assigned_name
    and t.status in ('approved','suspended')
 ),'[]'::jsonb),'recent_decisions',coalesce((
  select jsonb_agg(jsonb_build_object(
    'id',d.id,'teacher_name',d.teacher_name,'action',d.action,'occurred_at',d.occurred_at
  ) order by d.id desc)
  from (
    select a.id,t.display_name teacher_name,a.action,a.occurred_at
    from lq_private.school_governance_audit a
    join lq_private.schools s on s.id=a.school_id
    join public.profiles t on t.id=a.subject_id and t.role='teacher' and t.school_name=s.name
    where s.name=assigned_name and a.action in ('teacher_approved','teacher_rejected')
    order by a.id desc limit 5
  ) d
 ),'[]'::jsonb));
end $$;

create or replace function public.school_set_participation(p_school uuid,p_approved boolean,p_note text)
returns void language plpgsql security definer set search_path='' as $$
declare school lq_private.schools;
begin
 if not lq_private.is_division_admin(auth.uid()) then raise exception 'Division access required' using errcode='42501'; end if;
 if p_approved is null or length(btrim(coalesce(p_note,''))) not between 3 and 500 then raise exception 'Enter a decision reason'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
 select * into school from lq_private.schools where id=p_school for update;
 if school.id is null then raise exception 'School unavailable'; end if;
 if school.approved=p_approved then return; end if;
 update lq_private.schools set approved=p_approved where id=p_school;
 insert into lq_private.school_governance_audit(school_id,actor_id,action,note)
 values(p_school,auth.uid(),case when p_approved then 'school_approved' else 'school_paused' end,btrim(p_note));
end $$;

create or replace function public.school_review_principal(p_applicant uuid,p_approve boolean,p_note text)
returns void language plpgsql security definer set search_path='' as $$
declare applicant public.profiles; school lq_private.schools;
begin
 if not lq_private.is_division_admin(auth.uid()) then raise exception 'Division access required' using errcode='42501'; end if;
 if p_approve is null or length(btrim(coalesce(p_note,''))) not between 3 and 500 then raise exception 'Enter a decision reason'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
 select * into applicant from public.profiles where id=p_applicant for update;
 if applicant.id is null or applicant.role<>'admin' or applicant.status<>'pending'
    or applicant.profile_data->>'adminLevel' is distinct from 'principal-applicant' then
  raise exception 'Principal application unavailable' using errcode='42501';
 end if;
 select * into school from lq_private.schools s where s.name=applicant.school_name for update;
 if school.id is null then raise exception 'School unavailable'; end if;
 if p_approve then
  if not school.approved then raise exception 'Approve school participation first'; end if;
  if not exists(select 1 from auth.users u where u.id=applicant.id and u.email_confirmed_at is not null) then
   raise exception 'The principal must verify their email first';
  end if;
  if exists(select 1 from lq_private.school_principals a where a.school_id=school.id) then
   raise exception 'Remove the current principal assignment first';
  end if;
  insert into lq_private.school_principals values(applicant.id,school.id);
 end if;
 update public.profiles set status=case when p_approve then 'approved' else 'rejected' end,
  profile_data=coalesce(profile_data,'{}')||jsonb_build_object('registrationReviewNote',btrim(p_note))
 where id=applicant.id;
 insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action,note)
 values(school.id,auth.uid(),applicant.id,case when p_approve then 'principal_appointed' else 'principal_rejected' end,btrim(p_note));
end $$;

create or replace function public.school_remove_principal(p_school uuid,p_principal uuid,p_note text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not lq_private.is_division_admin(auth.uid()) then raise exception 'Division access required' using errcode='42501'; end if;
 if length(btrim(coalesce(p_note,''))) not between 3 and 500 then raise exception 'Enter a decision reason'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
 delete from lq_private.school_principals where school_id=p_school and account_id=p_principal;
 if not found then raise exception 'Principal assignment unavailable'; end if;
 update public.profiles set status='pending',
  profile_data=coalesce(profile_data,'{}')||jsonb_build_object('registrationReviewNote',btrim(p_note))
 where id=p_principal and status='approved' and profile_data->>'adminLevel'='principal-applicant';
 insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action,note)
 values(p_school,auth.uid(),p_principal,'principal_unassigned',btrim(p_note));
end $$;

revoke all on function public.school_governance_dashboard(),public.school_set_participation(uuid,boolean,text),
  public.school_review_principal(uuid,boolean,text),public.school_remove_principal(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.school_governance_dashboard(),public.school_set_participation(uuid,boolean,text),
  public.school_review_principal(uuid,boolean,text),public.school_remove_principal(uuid,uuid,text) to authenticated;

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
     or new.email is null or form->>'noticeVersion' is distinct from '2026-11-09-preview-1'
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

CREATE OR REPLACE FUNCTION public.registration_queue()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare viewer public.profiles%rowtype;
begin
  select * into viewer from public.profiles where id=auth.uid() and status='approved';
  if viewer.role is null or viewer.role not in ('admin','teacher') then
    raise exception 'Staff access required' using errcode='42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',p.id,'display_name',p.display_name,'email',p.email,'role',p.role,'status',p.status,
      'grade_level',p.grade_level,'school_name',p.school_name,'section',p.section,
      'lrn',p.lrn,'username',p.username,'class_code',p.class_code,'teacher_id',p.teacher_id,
      'created_at',p.created_at,'employee_id',p.profile_data->>'employeeId',
      'department',p.profile_data->>'department','review_note',p.profile_data->>'registrationReviewNote',
      'email_confirmed',case when p.role='teacher' then exists (
        select 1 from auth.users u where u.id=p.id and u.email_confirmed_at is not null
      ) end
    ) order by p.created_at desc)
    from public.profiles p
    where (viewer.role='admin' and p.role='teacher' and (
      lq_private.can_review_school_teacher(viewer.id,p.school_name,p.profile_data->>'registrationReviewer'='school-principal')
      or (lq_private.is_division_admin(viewer.id) and p.status is distinct from 'pending')
    ))
       or (viewer.role='teacher' and p.role='student' and p.teacher_id=viewer.id::text
         and (p.status in ('pending','rejected') or exists (
           select 1 from lq_private.teacher_assignments a where a.student_id=p.id and a.teacher_id=viewer.id
         )))
  ),'[]'::jsonb);
end $function$;

CREATE OR REPLACE FUNCTION public.review_registration(p_id uuid, p_decision text, p_class_code text DEFAULT NULL::text, p_edits jsonb DEFAULT '{}'::jsonb, p_note text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  viewer public.profiles%rowtype;
  applicant public.profiles%rowtype;
  code text;
  next_status text;
  next_lrn text;
  next_grade text;
  next_name text;
  next_school text;
  next_section text;
begin
  if exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin') then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  end if;
  select * into viewer from public.profiles where id=auth.uid() and status='approved' for share;
  if viewer.role is null or viewer.role not in ('teacher','admin') then
    raise exception 'Staff access required' using errcode='42501';
  end if;
  if p_decision is null or p_decision not in ('approve','reject') or length(coalesce(p_note,''))>500 then
    raise exception 'Invalid review details';
  end if;
  select * into applicant from public.profiles where id=p_id for update;
  if applicant.id is null or applicant.status<>'pending'
     or not ((viewer.role='admin' and applicant.role='teacher'
       and (lq_private.is_division_admin(viewer.id)
         or lq_private.can_review_school_teacher(viewer.id,applicant.school_name,true)))
       or (viewer.role='teacher' and applicant.role='student' and applicant.teacher_id is not distinct from viewer.id::text)) then
    raise exception 'This application is unavailable for review' using errcode='42501';
  end if;

  if applicant.role='teacher' and not lq_private.can_review_school_teacher(
    viewer.id,applicant.school_name,applicant.profile_data->>'registrationReviewer'='school-principal'
  ) then
    raise exception 'The assigned school principal reviews this application';
  end if;

  next_status := case when p_decision='approve' then 'approved' else 'rejected' end;
  if applicant.role='teacher' and next_status='approved' then
    if not exists(select 1 from auth.users u where u.id=applicant.id and u.email_confirmed_at is not null) then
      raise exception 'The teacher must verify their email first';
    end if;
    code := upper(btrim(coalesce(nullif(p_class_code,''),applicant.class_code,'')));
    if code !~ '^[A-Z0-9-]{4,40}$' then raise exception 'Invalid class code'; end if;
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-code:'||code,0));
    if exists(select 1 from public.profiles p where p.role='teacher' and p.id<>p_id and upper(p.class_code)=code) then
      raise exception 'Class code unavailable';
    end if;
    applicant.class_code := code;
  elsif applicant.role='student' and next_status='approved' then
    next_lrn := btrim(coalesce(p_edits->>'lrn',applicant.lrn,''));
    next_grade := coalesce(p_edits->>'gradeLevel',applicant.grade_level::text,'');
    next_name := btrim(coalesce(p_edits->>'name',applicant.display_name,''));
    next_school := btrim(coalesce(nullif(viewer.school_name,''),p_edits->>'schoolName',applicant.school_name,''));
    next_section := btrim(coalesce(p_edits->>'section',applicant.section,''));
    if next_lrn !~ '^[0-9]{12}$' or next_grade !~ '^(7|8|9|10)$'
       or length(next_name) not between 2 and 120 or length(next_school) not between 2 and 180
       or length(next_section)>80 then raise exception 'Invalid student details'; end if;
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-lrn:'||next_lrn,0));
    if exists(select 1 from public.profiles p where p.role='student' and p.id<>p_id and p.lrn=next_lrn) then
      raise exception 'Learner number unavailable';
    end if;
    applicant.lrn := next_lrn;
    applicant.grade_level := next_grade::integer;
    applicant.display_name := next_name;
    applicant.school_name := next_school;
    applicant.section := next_section;
    insert into lq_private.teacher_assignments(student_id,teacher_id)
    values(p_id,viewer.id) on conflict do nothing;
  end if;
  update public.profiles set status=next_status, class_code=applicant.class_code,
    display_name=applicant.display_name, school=applicant.school_name, school_name=applicant.school_name,
    lrn=applicant.lrn, learner_id=applicant.lrn, grade_level=applicant.grade_level, section=applicant.section,
    updated_at=now(), profile_data=profile_data||jsonb_build_object(
      'registrationReviewNote',p_note,'registrationReviewedBy',viewer.id,'registrationReviewedAt',now())
  where id=p_id;
  if applicant.role='teacher' then
    insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action,note)
    values((select id from lq_private.schools where name=applicant.school_name),viewer.id,applicant.id,
       case when next_status='approved' then 'teacher_approved' else 'teacher_rejected' end,p_note);
  end if;
end $function$;

CREATE OR REPLACE FUNCTION lq_private.can_read_performance(p_student uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select exists(select 1 from public.profiles v where v.id=auth.uid() and v.status='approved' and (
   v.id=p_student or
   (v.role='teacher' and exists(select 1 from lq_private.teacher_assignments a where a.student_id=p_student and a.teacher_id=v.id)) or
   (((v.role='admin' and (lq_private.is_division_admin(v.id)
      or lq_private.student_in_school(p_student,lq_private.principal_school(v.id))))
      or (v.role<>'admin' and exists(select 1 from lq_private.staff_roles r where r.viewer_id=v.id))) and exists(
     select 1 from lq_private.individual_access_grants g where g.viewer_id=v.id and g.student_id=p_student and g.expires_at>now()
   ))
 ));
$function$;

CREATE OR REPLACE FUNCTION public.privacy_bootstrap()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me jsonb; students jsonb;
begin
 select jsonb_build_object('id',p.id,'email',p.email,'display_name',p.display_name,'role',p.role,'status',p.status,
  'grade_level',p.grade_level,'school_name',p.school_name,'section',p.section,'lrn',p.lrn,'username',p.username,
  'class_code',p.class_code,'teacher_id',p.teacher_id,'created_at',p.created_at,
  'admin_scope',case when p.role='admin' then case when lq_private.is_division_admin(p.id) then 'division'
    when lq_private.principal_school(p.id) is not null then 'principal' else 'unassigned' end end,
  'assigned_school',case when p.role='admin' then lq_private.principal_school(p.id) end)
 into me from public.profiles p where p.id=auth.uid() and p.status='approved';
 if me is null then raise exception 'Approved account required' using errcode='42501'; end if;
 select coalesce(jsonb_agg(public.privacy_individual_report(p.id)),'[]'::jsonb) into students
 from public.profiles p where p.role='student' and lq_private.can_read_performance(p.id);
 return jsonb_build_object('profile',me,'students',students);
end $function$;

CREATE OR REPLACE FUNCTION public.privacy_admin_summary()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare assigned_name text := lq_private.principal_school(auth.uid());
begin
 if not lq_private.is_division_admin(auth.uid()) and assigned_name is null then
  raise exception 'Administrator access required' using errcode='42501';
 end if;
 -- Aggregate-only, with small-group suppression. No identities, aliases or individual results.
 return coalesce((select jsonb_agg(to_jsonb(g)) from (
   select p.grade_level as grade,count(*) as participants,
    case when count(*)>=5 then round(avg(jsonb_array_length(coalesce(s.completed_quests,'[]'::jsonb))),1) else null end as average_completed_activities,
    count(*)<5 as detail_suppressed
   from public.profiles p left join public.student_progress s on s.user_id=p.id
   where p.role='student' and p.status='approved'
     and (lq_private.is_division_admin(auth.uid()) or lq_private.student_in_school(p.id,assigned_name))
   group by p.grade_level
 )g),'[]'::jsonb);
end $function$;

-- This report returns a single masked dataset for the screen and both exports.
create or replace function public.principal_monthly_report(p_period text, p_kind text, p_grade integer default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  assigned_school_name text := lq_private.principal_school(auth.uid());
  current_month date := pg_catalog.date_trunc('month', now() at time zone 'Asia/Manila')::date;
  selected_month date;
  trend_end date;
  report jsonb;
begin
  if assigned_school_name is null then
    raise exception 'Approved school assignment required' using errcode='42501';
  end if;
  if p_period is null or p_period !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])$'
    or p_kind is null or p_kind not in ('all','games','activities')
    or (p_grade is not null and p_grade not between 7 and 10) then
    raise exception 'Invalid report filters';
  end if;

  selected_month := (p_period||'-01')::date;
  if selected_month>current_month then raise exception 'Choose a current or past month'; end if;
  trend_end := least(selected_month,(current_month-interval '1 month')::date);

  with trend_months as (
    select month::date as period
    from pg_catalog.generate_series(trend_end-interval '2 months',trend_end,interval '1 month') month
    where month>='2000-01-01'::date
  ), periods as (
    select period from trend_months
    union select selected_month
  ), month_bounds as (
    select period, period::timestamp at time zone 'Asia/Manila' starts,
      least((period+interval '1 month') at time zone 'Asia/Manila',now()) ends
    from periods
  ), grade_filter as (
    select grade from pg_catalog.generate_series(7,10) grade
    where p_grade is null or grade=p_grade
  ), roster as (
    select p.id,p.grade_level grade,p.created_at
    from public.profiles p join grade_filter g on g.grade=p.grade_level
    where p.role='student' and p.status='approved' and lq_private.student_in_school(p.id,assigned_school_name)
  ), activity_by_learner as (
    select b.period,r.id,r.grade,q.games,a.activities
    from month_bounds b join roster r on r.created_at<b.ends
    cross join lateral (
      select count(*) games
      from public.quest_sessions q
      where q.user_id=r.id and q.finished_at>=b.starts and q.finished_at<b.ends
        and q.next_index=cardinality(q.question_ids)
    ) q
    cross join lateral (
      select count(*) activities
      from lq_private.activity_completions a
      where a.student_id=r.id and a.completed_at>=b.starts and a.completed_at<b.ends
    ) a
  ), grade_totals as (
    select p.period,g.grade,count(a.id) enrolled,
      count(a.id) filter(where a.games>0) game_learners,
      count(a.id) filter(where a.activities>0) activity_learners,
      count(a.id) filter(where a.games>0 or a.activities>0) any_learners,
      coalesce(sum(a.games),0) games,coalesce(sum(a.activities),0) activities
    from periods p cross join grade_filter g
    left join activity_by_learner a on a.period=p.period and a.grade=g.grade
    group by p.period,g.grade
  ), classified as (
    select *,
      case when enrolled=0 then 'no_data'
        when enrolled<5 or game_learners between 1 and 4 or activity_learners between 1 and 4 then 'withheld'
        else 'available'
      end state,
      case p_kind when 'games' then game_learners when 'activities' then activity_learners else any_learners end learners
    from grade_totals
  ), report_groups as (
    select period,grade,state,enrolled::numeric,learners::numeric,games,activities from classified
    union all
    select period,null,
      case when bool_or(state='withheld') then 'withheld'
        when sum(enrolled)=0 then 'no_data' else 'available' end,
      sum(enrolled),sum(learners),sum(games),sum(activities)
    from classified group by period
  ), masked as (
    select period,grade,jsonb_build_object(
      'state',state,
      'enrolled',case when state='available' then enrolled end,
      'learners',case when state='available' then learners end,
      'games',case when state='available' then games end,
      'activities',case when state='available' then activities end
    ) data
    from report_groups
  )
  select jsonb_build_object(
    'scope','principal-school','school_name',assigned_school_name,'period',p_period,'kind',p_kind,
    'grade',p_grade,'in_progress',selected_month=current_month,'generated_at',now(),
    'summary',(select data from masked where grade is null and period=selected_month),
    'grades',(select jsonb_agg(data||jsonb_build_object('grade',grade) order by grade)
      from masked where grade is not null and period=selected_month),
    'trend',coalesce((select jsonb_agg(data||jsonb_build_object('period',to_char(period,'YYYY-MM')) order by period)
      from masked where grade is null and period in (select period from trend_months)),'[]'::jsonb)
  ) into report;
  return report;
end $$;

revoke all on function public.principal_monthly_report(text,text,integer) from public,anon,authenticated;
grant execute on function public.principal_monthly_report(text,text,integer) to authenticated;

CREATE OR REPLACE FUNCTION public.privacy_monthly_report(p_period text, p_kind text, p_grade integer DEFAULT NULL::integer, p_section text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare viewer public.profiles; start_at timestamptz; end_at timestamptz; result jsonb; rows_data jsonb; total_rows integer; assigned_name text; school_report jsonb;
begin
 select * into viewer from public.profiles where id=auth.uid() and status='approved';
 if viewer.id is null or viewer.role not in ('teacher','admin') then raise exception 'Staff report access required' using errcode='42501'; end if;
 if p_period is null or p_kind is null or p_period !~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])$' or p_kind not in ('games','activities') or (p_grade is not null and p_grade not between 7 and 10) or length(coalesce(p_section,''))>100 then raise exception 'Invalid report filters'; end if;
 start_at:=(p_period||'-01')::timestamp at time zone 'Asia/Manila';
 end_at:=((p_period||'-01')::date+interval '1 month')::timestamp at time zone 'Asia/Manila';
 if viewer.role='admin' then
  assigned_name:=lq_private.principal_school(viewer.id);
  if assigned_name is null and not lq_private.is_division_admin(viewer.id) then
   raise exception 'Approved school assignment required' using errcode='42501';
  end if;
  if assigned_name is not null and p_section is not null then raise exception 'School reports are grouped by grade'; end if;
  -- Keep the older endpoint behind the same privacy checks for principals.
  if assigned_name is not null then
   school_report:=public.principal_monthly_report(p_period,p_kind,p_grade);
   select coalesce(jsonb_agg(jsonb_build_object(
    'grade',row->'grade','participants',row->'enrolled',
    'records',case when p_kind='games' then row->'games' else row->'activities' end,
    'note',case row->>'state' when 'withheld' then 'Withheld for privacy' else '' end
   ) order by (row->>'grade')::int),
   '[]'::jsonb) into rows_data
   from jsonb_array_elements(school_report->'grades') row
   where row->>'state'<>'no_data';
  else
  -- Match the existing division aggregate scope; never return identities or scores.
  with scope as (
   select p.id,p.grade_level from public.profiles p where p.role='student' and p.status='approved' and p.created_at<end_at
    and (lq_private.is_division_admin(viewer.id) or lq_private.student_in_school(p.id,assigned_name))
    and (p_grade is null or p.grade_level=p_grade) and (p_section is null or p.section=p_section)
  ), counts as (
   select s.grade_level grade,count(*) participants,
    sum(case when p_kind='games' then (select count(*) from public.quest_sessions q where q.user_id=s.id and q.finished_at>=start_at and q.finished_at<end_at and q.next_index=cardinality(q.question_ids))
      else (select count(*) from lq_private.activity_completions a where a.student_id=s.id and a.completed_at>=start_at and a.completed_at<end_at) end) records
   from scope s group by s.grade_level
  ) select coalesce(jsonb_agg(jsonb_build_object('grade',grade,'participants',participants,'records',case when participants>=5 then records else null end,'note',case when participants<5 then 'Withheld: fewer than 5 learners' else '' end) order by grade),'[]'::jsonb) into rows_data from counts;
  end if;
  result:=jsonb_build_object('scope','aggregate','school_name',assigned_name,'columns',jsonb_build_array(jsonb_build_object('key','grade','label','Grade'),jsonb_build_object('key','participants','label','Learners in scope'),jsonb_build_object('key','records','label','Monthly completed records'),jsonb_build_object('key','note','label','Privacy note')),'rows',rows_data,'total',jsonb_array_length(rows_data),'limited',false);
 else
  with scope as (
   select p.id,p.display_name,p.grade_level,p.section,p.school_name from public.profiles p
   where p.role='student' and p.status='approved' and lq_private.can_read_performance(p.id)
    and exists(select 1 from lq_private.teacher_assignments a where a.teacher_id=viewer.id and a.student_id=p.id)
    and (p_grade is null or p.grade_level=p_grade) and (p_section is null or p.section=p_section)
  ), records as (
   select s.display_name student,s.grade_level grade,s.section,s.school_name school,q.module_id module,q.game_mode activity,q.difficulty,
    q.finished_at occurred_at,q.score correct_answers,cardinality(q.question_ids) questions
   from scope s join public.quest_sessions q on q.user_id=s.id
   where p_kind='games' and q.finished_at>=start_at and q.finished_at<end_at and q.next_index=cardinality(q.question_ids)
   union all
   select s.display_name,s.grade_level,s.section,s.school_name,split_part(a.activity_id,':',2),a.activity_id,null,a.completed_at,null,null
   from scope s join lq_private.activity_completions a on a.student_id=s.id
   where p_kind='activities' and a.completed_at>=start_at and a.completed_at<end_at
  ), bounded as (select * from records order by occurred_at,student limit 1000)
  select coalesce((select jsonb_agg(to_jsonb(b) order by b.occurred_at,b.student) from bounded b),'[]'::jsonb),(select count(*) from records) into rows_data,total_rows;
  result:=jsonb_build_object('scope','assigned-students','columns',jsonb_build_array(
   jsonb_build_object('key','student','label','Student'),jsonb_build_object('key','grade','label','Grade'),jsonb_build_object('key','section','label','Section'),jsonb_build_object('key','school','label','School'),jsonb_build_object('key','module','label','Module'),jsonb_build_object('key','activity','label','Activity / mode'),jsonb_build_object('key','difficulty','label','Difficulty'),jsonb_build_object('key','occurred_at','label','Completed (Philippine time)')) || case when p_kind='games' then jsonb_build_array(jsonb_build_object('key','correct_answers','label','Correct answers'),jsonb_build_object('key','questions','label','Questions')) else '[]'::jsonb end,
   'rows',rows_data,'total',total_rows,'limited',total_rows>1000);
 end if;
 return result||jsonb_build_object('period',p_period,'kind',p_kind,'generated_at',now(),'timezone','Asia/Manila','grade',p_grade,'section',p_section,'notes',jsonb_build_array(
  'Monthly activity, not lifetime progress or a historical roster snapshot. Current permissions and assignments apply.',
  case when p_kind='games' then 'Completed server-graded games only; unfinished games and legacy quiz-result records are excluded to avoid double counting.' else 'Dated activity-completion events only. Undated legacy progress, badge totals and writing drafts are not assigned to a month.' end,
  'Dates use Philippine time. The start of the next month is excluded.'));
end $function$;

-- Continue showing the welcome tour once for newly approved accounts.
create or replace function public.claim_new_account_guide()
returns boolean language plpgsql security definer set search_path='' as $$
declare claimed uuid;
begin
 if auth.uid() is null then return false; end if;
 if not exists(
  select 1 from public.profiles p join auth.users u on u.id=p.id
  cross join lq_private.guide_rollout r
  where p.id=auth.uid() and p.status='approved'
   and p.created_at>=r.activated_at and u.created_at>=r.activated_at
   and (p.role in ('student','teacher') or lq_private.principal_school(p.id) is not null)
 ) then return false; end if;
 insert into lq_private.guide_receipts(user_id) values(auth.uid())
 on conflict do nothing returning user_id into claimed;
 return claimed is not null;
end $$;

revoke all on function public.claim_new_account_guide() from public,anon;
grant execute on function public.claim_new_account_guide() to authenticated;

commit;
