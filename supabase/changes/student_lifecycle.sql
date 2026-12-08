begin;

create table lq_private.student_cases (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  school text not null,
  destination text,
  kind text not null check (kind in ('flag','transfer','deletion')),
  state text not null default 'pending' check (state in ('pending','completed','declined')),
  created_by uuid not null,
  decided_by uuid,
  created_at timestamptz not null default now()
);
create unique index student_case_open on lq_private.student_cases(student_id,kind) where state='pending';
alter table lq_private.student_cases enable row level security;
revoke all on lq_private.student_cases from public, anon, authenticated;

create function public.student_lifecycle_workspace()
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
    'cases', coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',case when c.kind='transfer' and c.state<>'pending' then 'Learner transfer' else p.display_name end,'school',c.school,'destination',c.destination,
      'kind',c.kind,'grade',case when c.state='pending' then p.grade_level end,'state',c.state,'incoming',coalesce(c.destination=actor_school,false)) order by c.created_at desc)
      from lq_private.student_cases c join public.profiles p on p.id=c.student_id
      where (division and c.kind='deletion') or (
        actor_school in (c.school,c.destination) and (
          (c.kind='transfer' and (c.state<>'pending' or exists(
            select 1 from lq_private.rollover_roster(c.school) r where r.id=c.student_id
          ))) or exists(select 1 from roster r where r.id=c.student_id)
        )
      )),'[]'::jsonb)
  ));
end $$;

create function public.student_lifecycle_action(p_action text,p_student uuid default null,p_case uuid default null,
  p_destination text default null,p_teacher uuid default null,p_grade integer default null,p_section text default null)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); actor_school text := lq_private.principal_school(auth.uid());
  learner public.profiles%rowtype; faculty public.profiles%rowtype; task lq_private.student_cases%rowtype;
  scope uuid; next_state text;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  actor_school := lq_private.principal_school(actor);
  if p_action is null or p_action not in ('flag','transfer','deletion','place','close','accept','dismiss') then
    raise exception 'Unknown learner action';
  end if;
  if p_action in ('accept','dismiss') then
    select * into task from lq_private.student_cases where id=p_case and state='pending' for update;
    if task.id is null or actor_school is null or
      (p_action='accept' and (task.kind<>'transfer' or task.destination is distinct from actor_school)) or
      (p_action='dismiss' and actor_school is distinct from task.school and actor_school is distinct from task.destination) or
      (p_action='dismiss' and task.kind='deletion')
    then raise exception 'Request is unavailable' using errcode='42501'; end if;
    p_student := task.student_id;
  end if;

  select * into learner from public.profiles p where p.id=p_student and p.role='student' for update;
  if p_action='flag' then
    select * into faculty from public.profiles p where p.id=actor and p.role='teacher' and p.status='approved';
    actor_school := faculty.school_name;
    if learner.teacher_id is distinct from actor::text or not exists(select 1 from lq_private.teacher_assignments a
      where a.student_id=learner.id and a.teacher_id=actor)
    then raise exception 'Learner is unavailable' using errcode='42501'; end if;
  end if;
  if learner.id is null or actor_school is null or not exists(select 1 from lq_private.rollover_roster(
    case when p_action in ('accept','dismiss') then task.school else actor_school end) r where r.id=learner.id)
  then raise exception 'Learner is unavailable' using errcode='42501'; end if;
  if p_action in ('place','transfer','accept') and learner.status<>'approved' then
    raise exception 'Only active accounts can change enrollment';
  end if;
  if p_action='transfer' and (p_destination is not distinct from actor_school or not exists(
    select 1 from lq_private.schools s join lq_private.school_principals sp on sp.school_id=s.id
    join public.profiles p on p.id=sp.account_id and p.role='admin' and p.status='approved'
    where s.approved and s.name=p_destination))
  then raise exception 'Choose a participating school with an active principal'; end if;

  if p_action in ('place','accept') then
    if p_action='accept' and learner.grade_level is distinct from p_grade then
      raise exception 'Choose a class in the learner’s current grade';
    end if;
    select t.* into faculty from lq_private.teacher_classes c join public.profiles t on t.id=c.teacher_id
    where t.id=p_teacher and t.role='teacher' and t.status='approved' and t.school_name=actor_school
      and c.grade=p_grade and c.section=p_section for share of t;
    if faculty.id is null then raise exception 'Choose an active class at your school'; end if;
    delete from lq_private.teacher_assignments where student_id=learner.id;
    update public.profiles set teacher_id=faculty.id::text,class_code=faculty.class_code,grade_level=p_grade,
      section=p_section,school=actor_school,school_name=actor_school,updated_at=now(),
      profile_data=coalesce(profile_data,'{}'::jsonb)-'classroomInactive'
    where id=learner.id;
    insert into lq_private.teacher_assignments(student_id,teacher_id) values(learner.id,faculty.id);
    if p_action='accept' then
      update lq_private.student_cases set state='completed',decided_by=actor
      where student_id=learner.id and school=task.school and kind='flag' and state='pending';
    end if;
  elsif p_action='close' then
    update public.profiles set status='suspended',updated_at=now() where id=learner.id;
    update lq_private.participating_students set visible=false,opted_at=null,updated_at=now() where student_id=learner.id;
    update lq_private.student_cases set state='declined',decided_by=actor
    where student_id=learner.id and kind='transfer' and state='pending';
  end if;

  if p_action in ('flag','transfer','deletion') then
    insert into lq_private.student_cases(student_id,school,destination,kind,created_by)
    values(learner.id,actor_school,case when p_action='transfer' then p_destination end,p_action,actor)
    on conflict (student_id,kind) where state='pending' do nothing;
  elsif p_action in ('accept','dismiss') then
    next_state := case when p_action='accept' then 'completed' else 'declined' end;
    update lq_private.student_cases set state=next_state,decided_by=actor where id=task.id;
  end if;

  select s.id into scope from lq_private.schools s where s.name=actor_school;
  insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action)
    values(scope,actor,learner.id,'learner_'||p_action);
end $$;

revoke all on function public.student_lifecycle_workspace() from public,anon,authenticated;
revoke all on function public.student_lifecycle_action(text,uuid,uuid,text,uuid,integer,text) from public,anon,authenticated;
grant execute on function public.student_lifecycle_workspace() to authenticated;
grant execute on function public.student_lifecycle_action(text,uuid,uuid,text,uuid,integer,text) to authenticated;
create function public.current_learner_teacher()
returns text language sql stable security definer set search_path='' as $$
  select t.display_name from public.profiles p
  join lq_private.teacher_assignments a on a.student_id=p.id
  join public.profiles t on t.id=a.teacher_id and t.id::text=p.teacher_id
  where p.id=auth.uid() and p.role='student' and p.status='approved'
    and t.role='teacher' and t.status='approved' and t.school_name=p.school_name;
$$;
revoke all on function public.current_learner_teacher() from public,anon,authenticated;
grant execute on function public.current_learner_teacher() to authenticated;
commit;
