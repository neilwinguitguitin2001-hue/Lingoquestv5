begin;

-- Keep directory fields explicit. Learner performance remains behind its existing access grant.
create or replace function public.division_account_directory(
  p_search text default null, p_role text default null, p_status text default null, p_offset integer default 0
)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  actor uuid := auth.uid();
  search_text text := left(btrim(coalesce(p_search,'')),100);
begin
  if not lq_private.is_division_admin(actor) then
    raise exception 'Division access required' using errcode='42501';
  end if;
  return (
    with matching as (
      select p.id, coalesce(nullif(p.display_name,''),'Unnamed account') as name, p.role,p.status,p.school_name as school,
        p.id<>actor
          and not exists(select from lq_private.division_admins d where d.account_id=p.id)
          and (p.role<>'student' or lq_private.can_read_performance(p.id)) as can_manage_access,
        row_number() over(order by lower(p.display_name),p.id) as position
      from public.profiles p
      where p.role in ('teacher','student','admin')
        and (p_role is null or p.role=p_role)
        and (p_status is null or p.status=p_status)
        and (search_text='' or strpos(lower(coalesce(p.display_name,'')),lower(search_text))>0
          or strpos(lower(coalesce(p.school_name,'')),lower(search_text))>0)
      order by lower(p.display_name),p.id
      offset greatest(coalesce(p_offset,0),0) limit 26
    )
    select jsonb_build_object('accounts',coalesce((
      select jsonb_agg(to_jsonb(page)-'position' order by page.position)
      from (select * from matching order by position limit 25) page
    ),'[]'::jsonb),'more',count(*)>25) from matching
  );
end $$;

create or replace function public.principal_rejected_teacher_queue()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare assigned_school text := lq_private.principal_school(auth.uid());
begin
  if assigned_school is null then raise exception 'School principal access required' using errcode='42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name) order by p.created_at desc)
    from public.profiles p join lq_private.schools s on s.name=p.school_name
    where p.role='teacher' and p.status='rejected' and s.name=assigned_school
      and not exists(select from lq_private.school_governance_audit a where a.school_id=s.id
        and a.subject_id=p.id and a.action='rejected_teacher_dismissed')
  ),'[]'::jsonb);
end $$;

create or replace function public.principal_dismiss_rejected_teacher(p_target uuid)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); assigned_school text; target_school uuid;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  assigned_school := lq_private.principal_school(actor);
  if assigned_school is null then raise exception 'School principal access required' using errcode='42501'; end if;
  select s.id into target_school from public.profiles p join lq_private.schools s on s.name=p.school_name
    where p.id=p_target and p.role='teacher' and p.status='rejected' and s.name=assigned_school for update of p;
  if not found then raise exception 'Rejected teacher application is unavailable' using errcode='42501'; end if;
  if exists(select from lq_private.school_governance_audit a where a.school_id=target_school
    and a.subject_id=p_target and a.action='rejected_teacher_dismissed') then return; end if;
  insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action,note)
  values(target_school,actor,p_target,'rejected_teacher_dismissed','Dismissed from the school application queue');
end $$;

create or replace function public.division_delete_rejected_teacher(p_target uuid,p_reason text)
returns void language plpgsql security definer set search_path='' as $$
declare
  actor uuid := auth.uid();
  target public.profiles%rowtype;
  school_id uuid;
  dependent record;
  linked boolean;
begin
  if length(btrim(coalesce(p_reason,''))) not between 3 and 500 then
    raise exception 'Enter a reason of 3–500 characters.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  if not lq_private.is_division_admin(actor) then raise exception 'Division access required' using errcode='42501'; end if;
  select * into target from public.profiles p where p.id=p_target for update;
  if target.id is null or target.role is distinct from 'teacher' or target.status is distinct from 'rejected'
    or target.id=actor or exists(select from lq_private.division_admins d where d.account_id=p_target)
    or exists(select from lq_private.school_principals s where s.account_id=p_target)
  then raise exception 'Rejected teacher account is unavailable' using errcode='42501'; end if;
  perform 1 from auth.users u where u.id=p_target for update;
  if not found then raise exception 'Sign-in record is unavailable. Contact the database administrator.'; end if;

  if exists(select from public.profiles p where p.teacher_id=p_target::text)
    or exists(select from storage.objects o where o.owner_id=p_target::text)
    or exists(select from auth.sessions s where s.user_id=p_target)
    or exists(select from lq_private.school_governance_audit a where a.actor_id=p_target)
  then raise exception 'This account has linked records. Request a retention review before deleting it.'; end if;

  -- Refuse deletion when it would remove or detach application records, including notice receipts.
  for dependent in
    select format('%I.%I',n.nspname,c.relname) as relation,a.attname as column_name
    from pg_catalog.pg_constraint k join pg_catalog.pg_class c on c.oid=k.conrelid
      join pg_catalog.pg_namespace n on n.oid=c.relnamespace
      join pg_catalog.pg_attribute a on a.attrelid=c.oid and a.attnum=k.conkey[1]
    where k.contype='f' and k.confrelid in ('public.profiles'::regclass,'auth.users'::regclass)
      and cardinality(k.conkey)=1 and n.nspname<>'auth' and c.oid<>'public.profiles'::regclass
  loop
    execute format('select exists(select from %s where %I=$1)',dependent.relation,dependent.column_name) into linked using p_target;
    if linked then raise exception 'This account has linked records. Request a retention review before deleting it.'; end if;
  end loop;

  delete from auth.users u where u.id=p_target;
  if not found or exists(select from public.profiles p where p.id=p_target) then
    raise exception 'The account could not be deleted completely.';
  end if;
  select s.id into school_id from lq_private.schools s where s.name=target.school_name;
  insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action,note)
  values(school_id,actor,p_target,'rejected_teacher_deleted',btrim(p_reason));
end $$;

revoke all on function public.division_account_directory(text,text,text,integer),public.principal_rejected_teacher_queue(),
  public.principal_dismiss_rejected_teacher(uuid),public.division_delete_rejected_teacher(uuid,text) from public,anon,authenticated;
grant execute on function public.division_account_directory(text,text,text,integer),public.principal_rejected_teacher_queue(),
  public.principal_dismiss_rejected_teacher(uuid),public.division_delete_rejected_teacher(uuid,text) to authenticated;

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
  if lq_private.is_division_admin(viewer.id) then
    -- The division roster uses teacher names for its classroom filter.
    return coalesce((select jsonb_agg(jsonb_build_object(
      'id',p.id,'display_name',p.display_name,'role',p.role,'status',p.status,'school_name',p.school_name
    ) order by p.display_name,p.id) from public.profiles p where p.role='teacher' and p.status='approved'),'[]'::jsonb);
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
    where (viewer.role='admin' and p.role='teacher' and p.status='pending' and (
      lq_private.can_review_school_teacher(viewer.id,p.school_name,p.profile_data->>'registrationReviewer'='school-principal')
    ))
       or (viewer.role='teacher' and p.role='student' and p.teacher_id=viewer.id::text
         and (p.status in ('pending','rejected') or exists (
           select 1 from lq_private.teacher_assignments a where a.student_id=p.id and a.teacher_id=viewer.id
         )))
  ),'[]'::jsonb);
end $function$;

commit;
