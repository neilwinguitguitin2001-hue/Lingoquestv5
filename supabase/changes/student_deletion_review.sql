begin;

alter table lq_private.student_cases
  alter column student_id drop not null,
  drop constraint student_cases_student_id_fkey,
  add constraint student_cases_student_id_fkey foreign key (student_id) references public.profiles(id) on delete set null,
  drop constraint student_cases_state_check,
  add constraint student_cases_state_check check (state in ('pending','approved','completed','declined')),
  add column request_reason text,
  add column review_note text,
  add column approved_by uuid,
  add column reviewed_at timestamptz;

-- Earlier requests remain visible. New submissions must include a reason.
alter table lq_private.student_cases add constraint deletion_request_reason
  check (kind <> 'deletion' or state <> 'pending' or student_id is null or
    (request_reason is not null and length(btrim(request_reason)) between 5 and 500)) not valid;
drop index lq_private.student_case_open;
create unique index student_case_open on lq_private.student_cases(student_id,kind)
  where state in ('pending','approved');

-- Preserve the existing partial-index inference used by enrollment flags and transfers.
create unique index student_case_pending on lq_private.student_cases(student_id,kind) where state='pending';

create table lq_private.student_deletion_permissions (
  account_id uuid primary key references lq_private.division_admins(account_id) on delete cascade,
  can_review boolean not null default false,
  can_execute boolean not null default false
);
alter table lq_private.student_deletion_permissions enable row level security;
revoke all on lq_private.student_deletion_permissions from public,anon,authenticated;

insert into lq_private.student_deletion_permissions(account_id,can_review,can_execute)
select d.account_id,true,true from lq_private.division_admins d
join public.profiles p on p.id=d.account_id where p.role='admin' and p.status='approved';

create or replace function public.student_lifecycle_workspace()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor_school text := lq_private.principal_school(auth.uid());
  division boolean := coalesce(lq_private.is_division_admin(auth.uid()),false);
begin
  if actor_school is null and not division then raise exception 'School access required' using errcode='42501'; end if;
  return (with roster as materialized (select * from lq_private.rollover_roster(actor_school))
    select jsonb_build_object(
    'students', coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'name',r.name,'grade',r.grade,'section',r.section,'teacher',r.teacher_id,'status',p.status) order by r.name)
      from roster r join public.profiles p on p.id=r.id),'[]'::jsonb),
    'classes', coalesce((select jsonb_agg(jsonb_build_object('teacher',t.id,'name',t.display_name,'grade',c.grade,'section',c.section) order by c.grade,t.display_name,c.section)
      from lq_private.teacher_classes c join public.profiles t on t.id=c.teacher_id
      where t.role='teacher' and t.status='approved' and t.school_name=actor_school),'[]'::jsonb),
    'schools', coalesce((select jsonb_agg(s.name order by s.name) from lq_private.schools s
      join lq_private.school_principals sp on sp.school_id=s.id
      join public.profiles p on p.id=sp.account_id and p.role='admin' and p.status='approved'
      where s.approved and s.name<>actor_school),'[]'::jsonb),
    'cases', coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',case when c.kind='transfer' and c.state<>'pending' then 'Learner transfer' else coalesce(p.display_name,'Deleted account') end,'school',c.school,'destination',c.destination,
      'kind',c.kind,'grade',case when c.state='pending' then p.grade_level end,'state',c.state,'incoming',coalesce(c.destination=actor_school,false)) order by c.created_at desc)
      from lq_private.student_cases c left join public.profiles p on p.id=c.student_id
      where (division and c.kind='deletion') or (
        actor_school in (c.school,c.destination) and (
          (c.kind='transfer' and (c.state<>'pending' or exists(
            select 1 from lq_private.rollover_roster(c.school) r where r.id=c.student_id
          ))) or (c.kind='deletion' and c.state='completed' and c.student_id is null)
          or exists(select 1 from roster r where r.id=c.student_id)
        )
      )),'[]'::jsonb)
  ));
end $$;

create function public.submit_student_deletion_request(p_student uuid,p_reason text)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); actor_school text; scope uuid;
begin
  if length(btrim(coalesce(p_reason,''))) not between 5 and 500 then
    raise exception 'Enter a reason of 5 to 500 characters.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  actor_school := lq_private.principal_school(actor);
  if actor_school is null or not exists(
    select 1 from lq_private.rollover_roster(actor_school) r where r.id=p_student
  ) then raise exception 'Learner is unavailable' using errcode='42501'; end if;
  insert into lq_private.student_cases as c(student_id,school,kind,created_by,request_reason)
  values(p_student,actor_school,'deletion',actor,btrim(p_reason))
  on conflict (student_id,kind) where state in ('pending','approved')
    do update set request_reason=excluded.request_reason
    where c.school=excluded.school and c.state='pending';
  if not found then raise exception 'An active request already exists. Contact the division office.'; end if;
  select s.id into scope from lq_private.schools s where s.name=actor_school;
  insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action)
    values(scope,actor,p_student,'learner_deletion_requested');
end $$;

create function public.division_student_deletion_requests()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare permissions lq_private.student_deletion_permissions%rowtype;
begin
  if not coalesce(lq_private.is_division_admin(auth.uid()),false) then
    raise exception 'Division access required' using errcode='42501';
  end if;
  select * into permissions from lq_private.student_deletion_permissions p where p.account_id=auth.uid();
  return jsonb_build_object(
    'canReview',coalesce(permissions.can_review,false),
    'canExecute',coalesce(permissions.can_execute,false),
    'requests',coalesce((select jsonb_agg(jsonb_build_object(
      'id',c.id,'name',coalesce(p.display_name,'Deleted account'),'school',c.school,'state',c.state,
      'reason',case when permissions.can_review or permissions.can_execute then c.request_reason end,
      'decision',case when permissions.can_review or permissions.can_execute then c.review_note end
    ) order by (c.state in ('pending','approved')) desc,c.created_at desc)
    from lq_private.student_cases c left join public.profiles p on p.id=c.student_id
    where c.kind='deletion'),'[]'::jsonb)
  );
end $$;

create function public.division_decide_student_deletion(p_case uuid,p_action text,p_note text default null,p_confirmation text default null)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid();
  permissions lq_private.student_deletion_permissions%rowtype;
  task lq_private.student_cases%rowtype;
  learner public.profiles%rowtype;
  scope uuid; dependency record; linked boolean;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  if not coalesce(lq_private.is_division_admin(actor),false) then
    raise exception 'Division access required' using errcode='42501';
  end if;
  select * into permissions from lq_private.student_deletion_permissions p where p.account_id=actor;
  if p_action is null or p_action not in ('approve','dismiss','execute')
    or (p_action in ('approve','dismiss') and not coalesce(permissions.can_review,false))
    or (p_action='execute' and not coalesce(permissions.can_execute,false))
  then raise exception 'You are not authorized for this action' using errcode='42501'; end if;

  select * into task from lq_private.student_cases c where c.id=p_case and c.kind='deletion' for update;
  if task.id is null or task.state not in ('pending','approved')
    or (p_action='approve' and task.state<>'pending')
    or (p_action='execute' and (task.state<>'approved' or task.approved_by is null))
  then raise exception 'This request is unavailable for that action.'; end if;
  select s.id into scope from lq_private.schools s where s.name=task.school;
  if p_action in ('approve','dismiss') then
    if length(btrim(coalesce(p_note,''))) not between 5 and 500 then
      raise exception 'Enter a review decision of 5 to 500 characters.';
    end if;
    if p_action='approve' and task.request_reason is null then
      raise exception 'Ask the principal to add a reason before approving this request.';
    end if;
    update lq_private.student_cases
    set state=case when p_action='approve' then 'approved' else 'declined' end,
      review_note=btrim(p_note), approved_by=case when p_action='approve' then actor end,
      decided_by=actor, reviewed_at=now()
    where id=task.id;
  else
    select p.* into learner from public.profiles p where p.id=task.student_id and p.role='student' for update;
    if learner.id is null or learner.id=actor or learner.school_name is distinct from task.school
      or not exists(select 1 from lq_private.rollover_roster(task.school) r where r.id=learner.id)
      or btrim(coalesce(p_confirmation,'')) is distinct from learner.display_name
    then raise exception 'Check the learner’s current school and enter the exact name.'; end if;
    perform 1 from auth.users u where u.id=learner.id for update;
    if not found then raise exception 'The sign-in record is unavailable.'; end if;

    -- Keep unexpected links and educational records out of this deletion path.
    if exists(select from storage.objects o where o.owner_id=learner.id::text)
      or exists(select from lq_private.support_feedback f where f.author_id=learner.id)
      or exists(select from lq_private.student_cases c where c.student_id=learner.id
        and c.kind='transfer' and c.state='pending')
      or exists(select from lq_private.enrollment_history h where h.student_id=learner.id and h.ends_at is not null)
    then raise exception 'This account has linked records. Send it for a separate retention review.'; end if;
    for dependency in
      select format('%I.%I',n.nspname,t.relname) as relation, att.attname as field
      from pg_catalog.pg_constraint k join pg_catalog.pg_class t on t.oid=k.conrelid
      join pg_catalog.pg_namespace n on n.oid=t.relnamespace
      join pg_catalog.pg_attribute att on att.attrelid=t.oid and att.attnum=k.conkey[1]
      where k.contype='f' and k.confrelid in ('public.profiles'::regclass,'auth.users'::regclass)
        and cardinality(k.conkey)=1 and n.nspname<>'auth'
        and t.oid not in ('public.profiles'::regclass,'lq_private.student_cases'::regclass,'lq_private.enrollment_history'::regclass)
        and not (t.oid='lq_private.teacher_assignments'::regclass and att.attname='student_id')
    loop
      execute format('select exists(select from %s where %I=$1)',dependency.relation,dependency.field) into linked using learner.id;
      if linked then raise exception 'This account has linked records. Send it for a separate retention review.'; end if;
    end loop;
    update lq_private.student_cases set
      state=case when id=task.id then 'completed' when state='pending' then 'declined' else state end,
      decided_by=case when id=task.id or state='pending' then actor else decided_by end,
      request_reason=null,review_note=null
    where student_id=learner.id;
    delete from lq_private.teacher_assignments where student_id=learner.id;
    delete from auth.users where id=learner.id;
    if not found or exists(select from public.profiles where id=learner.id) then
      raise exception 'The account could not be deleted completely.';
    end if;
  end if;
  insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action)
  values(scope,actor,task.student_id,'learner_deletion_'||p_action);
end $$;

revoke all on function public.submit_student_deletion_request(uuid,text),
  public.division_student_deletion_requests(),public.division_decide_student_deletion(uuid,text,text,text)
  from public,anon,authenticated;
grant execute on function public.submit_student_deletion_request(uuid,text),
  public.division_student_deletion_requests(),public.division_decide_student_deletion(uuid,text,text,text) to authenticated;
commit;
