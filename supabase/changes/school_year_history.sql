begin;

create table if not exists lq_private.enrollment_history (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.profiles(id) on delete cascade,
  teacher_id uuid not null,
  school_name text,
  grade integer,
  section text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  inferred boolean not null default false,
  check (ends_at is null or ends_at > starts_at)
);
create unique index if not exists enrollment_history_open
  on lq_private.enrollment_history(student_id,teacher_id) where ends_at is null;
create index if not exists enrollment_history_school on lq_private.enrollment_history(school_name,starts_at);
create index if not exists enrollment_history_teacher on lq_private.enrollment_history(teacher_id,starts_at);
create index if not exists enrollment_history_student on lq_private.enrollment_history(student_id,starts_at);

create table if not exists lq_private.school_year_rollovers (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references lq_private.schools(id),
  start_year integer not null check(start_year between 2000 and 2099),
  effective_date date not null,
  revision integer not null default 1,
  classes jsonb not null,
  placements jsonb not null,
  previous_classes jsonb,
  roster_at_review jsonb not null,
  activated_at timestamptz,
  unique (school_id,start_year)
);
create unique index if not exists school_year_one_draft
  on lq_private.school_year_rollovers(school_id) where activated_at is null;

alter table lq_private.enrollment_history enable row level security;
alter table lq_private.school_year_rollovers enable row level security;
revoke all on lq_private.enrollment_history,lq_private.school_year_rollovers from public,anon,authenticated;

-- Approximation for periods before this migration. New changes produce exact intervals.
insert into lq_private.enrollment_history(student_id,teacher_id,school_name,grade,section,starts_at,inferred)
select p.id,t.id,coalesce(t.school_name,p.school_name),p.grade_level,btrim(coalesce(p.section,'')),
       coalesce(p.created_at,statement_timestamp()),true
from lq_private.teacher_assignments a join public.profiles p on p.id=a.student_id
join public.profiles t on t.id=a.teacher_id
where p.role='student' and p.status='approved' and t.role='teacher'
on conflict do nothing;

create or replace function lq_private.sync_enrollment(p_student uuid)
returns void language plpgsql security definer set search_path='' as $$
declare changed_at timestamptz := transaction_timestamp();
begin
  -- Discard intermediate states within the same transaction (e.g. a class transfer).
  delete from lq_private.enrollment_history where student_id=p_student and ends_at is null and starts_at>=changed_at;
  update lq_private.enrollment_history h set ends_at=changed_at
  where h.student_id=p_student and h.ends_at is null and not exists (
    select 1 from lq_private.teacher_assignments a join public.profiles p on p.id=a.student_id
    join public.profiles t on t.id=a.teacher_id
    where p.id=p_student and p.status='approved' and t.role='teacher' and a.teacher_id=h.teacher_id
      and coalesce(t.school_name,p.school_name) is not distinct from h.school_name
      and p.grade_level is not distinct from h.grade and btrim(coalesce(p.section,''))=h.section
  );
  insert into lq_private.enrollment_history(student_id,teacher_id,school_name,grade,section,starts_at)
  select p.id,t.id,coalesce(t.school_name,p.school_name),p.grade_level,btrim(coalesce(p.section,'')),changed_at
  from lq_private.teacher_assignments a join public.profiles p on p.id=a.student_id
  join public.profiles t on t.id=a.teacher_id
  where p.id=p_student and p.role='student' and p.status='approved' and t.role='teacher'
  on conflict do nothing;
end $$;

create or replace function lq_private.track_enrollment()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_table_name='teacher_assignments' then
    if tg_op<>'INSERT' then perform lq_private.sync_enrollment(old.student_id); end if;
    if tg_op='INSERT' then perform lq_private.sync_enrollment(new.student_id);
    elsif tg_op='UPDATE' and new.student_id<>old.student_id then perform lq_private.sync_enrollment(new.student_id);
    end if;
  elsif new.role='student' then
    perform lq_private.sync_enrollment(new.id);
  elsif new.role='teacher' and new.school_name is distinct from old.school_name then
    perform lq_private.sync_enrollment(a.student_id)
    from lq_private.teacher_assignments a where a.teacher_id=new.id;
  end if;
  return null;
end $$;

drop trigger if exists enrollment_assignment_history on lq_private.teacher_assignments;
create trigger enrollment_assignment_history after insert or update or delete on lq_private.teacher_assignments
for each row execute function lq_private.track_enrollment();
drop trigger if exists enrollment_profile_history on public.profiles;
create trigger enrollment_profile_history after update of status,grade_level,section,school_name on public.profiles
for each row when (old.status is distinct from new.status or old.grade_level is distinct from new.grade_level
  or old.section is distinct from new.section or old.school_name is distinct from new.school_name)
execute function lq_private.track_enrollment();

create or replace function public.save_classroom_student(p_student uuid,p_edits jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare faculty public.profiles%rowtype; learner public.profiles%rowtype;
  corrected_name text; corrected_lrn text; corrected_grade text; corrected_section text;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  select * into faculty from public.profiles where id=auth.uid() and role='teacher' and status='approved';
  select p.* into learner from public.profiles p join lq_private.teacher_assignments a on a.student_id=p.id
  where p.id=p_student and p.role='student' and p.status='approved' and a.teacher_id=faculty.id
    and (p.teacher_id=faculty.id::text or p.teacher_id is null) for update of p;
  if learner.id is null then raise exception 'This learner is unavailable for editing' using errcode='42501'; end if;
  if jsonb_typeof(p_edits) is distinct from 'object' or p_edits - array['name','lrn','learnerId','gradeLevel','section','schoolName'] <> '{}'::jsonb
  then raise exception 'Invalid learner changes'; end if;
  if p_edits ? 'schoolName' and nullif(btrim(p_edits->>'schoolName'),'') is distinct from coalesce(faculty.school_name,learner.school_name)
  then raise exception 'Ask your principal to arrange a school transfer'; end if;
  corrected_name:=btrim(coalesce(p_edits->>'name',learner.display_name,''));
  corrected_lrn:=btrim(coalesce(p_edits->>'lrn',p_edits->>'learnerId',learner.lrn,''));
  corrected_grade:=coalesce(p_edits->>'gradeLevel',learner.grade_level::text,'');
  corrected_section:=btrim(coalesce(p_edits->>'section',learner.section,''));
  if length(corrected_name) not between 2 and 120 or corrected_lrn !~ '^[0-9]{12}$'
    or corrected_grade !~ '^(7|8|9|10)$' or length(corrected_section)>80 then raise exception 'Invalid student details'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-lrn:'||corrected_lrn,0));
  if exists(select 1 from public.profiles where role='student' and lrn=corrected_lrn and id<>p_student)
  then raise exception 'Learner number unavailable'; end if;
  update public.profiles set display_name=corrected_name,lrn=corrected_lrn,learner_id=corrected_lrn,
    grade_level=corrected_grade::integer, section=corrected_section,teacher_id=faculty.id::text,
    school_name=coalesce(faculty.school_name,learner.school_name),school=coalesce(faculty.school_name,learner.school_name),
    updated_at=now()
  where id=p_student returning * into learner;
  return jsonb_build_object('id',learner.id,'role',learner.role,'status',learner.status,
    'display_name',learner.display_name,'email',learner.email,'lrn',learner.lrn,'grade_level',learner.grade_level,
    'section',learner.section,'school_name',learner.school_name,'class_code',learner.class_code,'teacher_id',learner.teacher_id,
    'created_at',learner.created_at,'username',learner.username);
end $$;

create or replace function lq_private.rollover_roster(p_school text)
returns table(id uuid,name text,grade integer,section text,teacher_id uuid) language sql stable set search_path='' as $$
  select distinct on(p.id) p.id,p.display_name,p.grade_level,btrim(coalesce(p.section,'')),t.id
  from lq_private.teacher_assignments a join public.profiles p on p.id=a.student_id
  join public.profiles t on t.id=a.teacher_id
  where p.role='student' and p.status in ('approved','suspended') and t.role='teacher'
    and (t.school_name=p_school or p.school_name=p_school)
    and (t.school_name=p_school or t.school_name is null)
    and not exists (select 1 from lq_private.teacher_assignments primary_assignment
      join public.profiles primary_teacher on primary_teacher.id=primary_assignment.teacher_id
      where primary_assignment.student_id=p.id and primary_teacher.id::text=p.teacher_id
        and primary_teacher.school_name is not null and primary_teacher.school_name<>p_school)
  order by p.id,(p.teacher_id=t.id::text) desc nulls last,t.id;
$$;

create or replace function lq_private.rollover_roster_signature(p_school text)
returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_array(r.id,r.grade,r.section,r.teacher_id) order by r.id),'[]'::jsonb)
  from lq_private.rollover_roster(p_school) r;
$$;

create or replace function public.school_year_dashboard(p_school uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare school_row lq_private.schools%rowtype; viewer public.profiles%rowtype;
begin
  select * into viewer from public.profiles where id=auth.uid() and status='approved';
  if lq_private.is_division_admin(auth.uid()) then
    return coalesce((select jsonb_agg(jsonb_build_object('school',s.name,'year',r.start_year,'effective',r.effective_date,
      'activated',r.activated_at,'classes',jsonb_array_length(r.classes),'placements',jsonb_array_length(r.placements))
      order by r.start_year desc,s.name) from lq_private.school_year_rollovers r join lq_private.schools s on s.id=r.school_id
      where p_school is null or s.id=p_school),'[]'::jsonb);
  end if;
  if viewer.role='teacher' then
    return (select jsonb_build_object('year',r.start_year,'effective',r.effective_date,'activated',r.activated_at,
      'classes',coalesce((select jsonb_agg(c) from jsonb_array_elements(r.classes) c where c->>'teacherId'=viewer.id::text),'[]'::jsonb),
      'learners',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,
        'grade',(j->>'grade')::int,'section',j->>'section') order by p.display_name)
        from jsonb_array_elements(r.placements) j join public.profiles p on p.id::text=j->>'studentId'
        where j->>'status'='placed' and j->>'teacherId'=viewer.id::text and p.role='student'
          and p.status='approved' and exists(select 1 from lq_private.rollover_roster(s.name) roster where roster.id=p.id)
      ),'[]'::jsonb))
      from lq_private.school_year_rollovers r join lq_private.schools s on s.id=r.school_id
      where s.name=viewer.school_name and s.approved order by r.start_year desc limit 1);
  end if;
  select * into school_row from lq_private.schools s where s.name=lq_private.principal_school(auth.uid());
  if school_row.id is null then raise exception 'School access required' using errcode='42501'; end if;
  return jsonb_build_object(
    'teachers',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'name',t.display_name) order by t.display_name)
      from public.profiles t where t.role='teacher' and t.status='approved' and t.school_name=school_row.name),'[]'::jsonb),
    'roster',coalesce((select jsonb_agg(to_jsonb(r) order by r.grade,r.name) from lq_private.rollover_roster(school_row.name) r),'[]'::jsonb),
    'classes',coalesce((select jsonb_agg(jsonb_build_object('teacherId',c.teacher_id,'grade',c.grade,'section',c.section) order by c.grade,c.section) from (
      select tc.teacher_id,tc.grade,tc.section from lq_private.teacher_classes tc join public.profiles t on t.id=tc.teacher_id
      where t.school_name=school_row.name and t.status='approved' and t.role='teacher'
      union
      select r.teacher_id,r.grade,r.section from lq_private.rollover_roster(school_row.name) r join public.profiles t on t.id=r.teacher_id
      where t.status='approved' and r.grade between 7 and 10 and
        not exists(select 1 from lq_private.teacher_class_setup x where x.teacher_id=r.teacher_id)
    ) c),'[]'::jsonb),
    'draft',(select to_jsonb(r)-'school_id'-'previous_classes'-'roster_at_review' from lq_private.school_year_rollovers r where r.school_id=school_row.id and r.activated_at is null),
    'draft_requires_review',coalesce((select r.roster_at_review is distinct from lq_private.rollover_roster_signature(school_row.name)
      from lq_private.school_year_rollovers r where r.school_id=school_row.id and r.activated_at is null),false),
    'history',coalesce((select jsonb_agg(jsonb_build_object('year',r.start_year,'effective',r.effective_date,
      'activated',r.activated_at,'previousClasses',r.previous_classes,'placements',jsonb_array_length(r.placements))
      order by r.start_year desc) from lq_private.school_year_rollovers r
      where r.school_id=school_row.id and r.activated_at is not null),'[]'::jsonb),
    'pending',(select count(*) from public.profiles p join public.profiles t on t.id::text=p.teacher_id
      where p.role='student' and p.status='pending' and t.role='teacher' and t.school_name=school_row.name)
  );
end $$;

create or replace function public.school_year_archived_roster(p_year integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare school_name_scope text := lq_private.principal_school(auth.uid()); archived_at timestamptz;
begin
  if school_name_scope is null then raise exception 'School access required' using errcode='42501'; end if;
  select r.activated_at into archived_at from lq_private.school_year_rollovers r
  join lq_private.schools s on s.id=r.school_id where s.name=school_name_scope and r.start_year=p_year;
  if archived_at is null then raise exception 'The archived roster is unavailable'; end if;
  return coalesce((select jsonb_agg(to_jsonb(e) order by e.grade,e.section,e.name) from (
    select distinct p.id,p.display_name name,h.grade,h.section,t.display_name teacher
    from lq_private.enrollment_history h join public.profiles p on p.id=h.student_id
    left join public.profiles t on t.id=h.teacher_id
    where h.school_name=school_name_scope and h.starts_at<archived_at and coalesce(h.ends_at,'infinity')>=archived_at
  ) e),'[]'::jsonb);
end $$;

create or replace function public.save_school_year(p_year integer,p_effective date,p_classes jsonb,p_placements jsonb,p_revision integer)
returns integer language plpgsql security definer set search_path='' as $$
declare school_row lq_private.schools%rowtype; saved lq_private.school_year_rollovers%rowtype;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  select * into school_row from lq_private.schools s where s.name=lq_private.principal_school(auth.uid());
  if school_row.id is null then raise exception 'School access required' using errcode='42501'; end if;
  if p_year is null or p_year not between 2000 and 2099 or extract(year from p_effective) is distinct from p_year::numeric
    or exists(select 1 from lq_private.school_year_rollovers r where r.school_id=school_row.id and r.activated_at is not null and r.start_year>=p_year)
    or jsonb_typeof(p_classes) is distinct from 'array' or jsonb_typeof(p_placements) is distinct from 'array'
  then raise exception 'Choose a new school year and an effective date in its first year'; end if;
  select * into saved from lq_private.school_year_rollovers r where r.school_id=school_row.id and r.activated_at is null for update;
  if coalesce(saved.revision,0) is distinct from p_revision then raise exception 'The draft changed. Reopen the school year before saving.'; end if;
  if jsonb_array_length(p_classes)>1000 or jsonb_array_length(p_placements)>20000 then raise exception 'This draft is too large'; end if;
  if exists(select 1 from jsonb_array_elements(p_classes) c where coalesce(c->>'grade','') !~ '^(7|8|9|10)$'
    or c->>'section' is null or length(btrim(c->>'section'))>80
    or not exists(select 1 from public.profiles t where t.id::text=c->>'teacherId' and t.role='teacher'
      and t.status='approved' and t.school_name=school_row.name)) then raise exception 'Choose a section and an approved teacher for each class'; end if;
  if exists(select 1 from jsonb_array_elements(p_classes) c group by c->>'teacherId',c->>'grade',lower(btrim(c->>'section')) having count(*)>1)
  then raise exception 'Each grade and optional section must appear once per teacher'; end if;
  if exists(
    with roster as materialized (select id,grade from lq_private.rollover_roster(school_row.name))
    select 1 from jsonb_array_elements(p_placements) p left join roster r on r.id::text=p->>'studentId'
    where r.id is null or coalesce(p->>'status','') not in ('placed','complete','transfer','unplaced')
      or (p->>'status'='complete' and r.grade is distinct from 10)
      or (p->>'status'='placed' and not exists(select 1 from jsonb_array_elements(p_classes) c
        where c->>'teacherId'=p->>'teacherId' and c->>'grade'=p->>'grade' and lower(btrim(c->>'section'))=lower(btrim(p->>'section'))))
  ) or exists(select 1 from jsonb_array_elements(p_placements) p group by p->>'studentId' having count(*)>1)
  then raise exception 'Check the draft placements against the current roster and next year’s classes'; end if;
  if saved.id is null then
    insert into lq_private.school_year_rollovers(school_id,start_year,effective_date,classes,placements,roster_at_review)
      values(school_row.id,p_year,p_effective,p_classes,p_placements,lq_private.rollover_roster_signature(school_row.name)) returning revision into p_revision;
  else
    update lq_private.school_year_rollovers set start_year=p_year,effective_date=p_effective,classes=p_classes,
      placements=p_placements,roster_at_review=lq_private.rollover_roster_signature(school_row.name),revision=revision+1 where id=saved.id returning revision into p_revision;
  end if;
  return p_revision;
end $$;

create or replace function public.activate_school_year(p_revision integer)
returns void language plpgsql security definer set search_path='' as $$
declare school_row lq_private.schools%rowtype; saved lq_private.school_year_rollovers%rowtype; entry jsonb; active_teacher record;
  chosen_teacher uuid; chosen_section text; chosen_grade integer; target_student uuid; destination_code text;
  archived_classes jsonb;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  select * into school_row from lq_private.schools s where s.name=lq_private.principal_school(auth.uid());
  if school_row.id is null then raise exception 'School access required' using errcode='42501'; end if;
  select * into saved from lq_private.school_year_rollovers r where r.school_id=school_row.id and r.activated_at is null for update;
  if saved.id is null or saved.revision is distinct from p_revision then raise exception 'Review and save the current draft first'; end if;
  if saved.roster_at_review is distinct from lq_private.rollover_roster_signature(school_row.name)
  then raise exception 'The live roster changed. Refresh, review the placements and save the draft again.'; end if;
  if saved.effective_date>(now() at time zone 'Asia/Manila')::date then raise exception 'Activation opens on the effective date'; end if;
  if exists(select 1 from public.profiles p join public.profiles t on t.id::text=p.teacher_id
    where p.role='student' and p.status='pending' and t.role='teacher' and t.school_name=school_row.name)
  then raise exception 'Resolve pending student applications before activation'; end if;
  if exists(select 1 from lq_private.rollover_roster(school_row.name) r
    full join jsonb_array_elements(saved.placements) p on p->>'studentId'=r.id::text
    where r.id is null or p is null or p->>'status'='unplaced' or (p->>'status'='complete' and r.grade is distinct from 10))
  then raise exception 'Review every learner and refresh any roster changes before activation'; end if;
  if exists(select 1 from jsonb_array_elements(saved.classes) c where not exists(
    select 1 from public.profiles t where t.id::text=c->>'teacherId' and t.school_name=school_row.name
      and t.status='approved' and t.role='teacher'))
  then raise exception 'A receiving teacher is unavailable. Update the draft.'; end if;
  archived_classes := public.school_year_dashboard()->'classes';
  -- All live roster writes and all enrollment-history writes commit as one unit.
  for active_teacher in select t.id from public.profiles t where t.school_name=school_row.name and t.role='teacher' and t.status in ('approved','suspended') loop
    insert into lq_private.teacher_class_setup values(active_teacher.id) on conflict do nothing;
    delete from lq_private.teacher_classes where teacher_id=active_teacher.id;
  end loop;
  insert into lq_private.teacher_classes(teacher_id,grade,section)
  select (c->>'teacherId')::uuid,(c->>'grade')::integer,btrim(c->>'section') from jsonb_array_elements(saved.classes) c;
  for entry in select p from jsonb_array_elements(saved.placements) p loop
    target_student := (entry->>'studentId')::uuid;
    delete from lq_private.teacher_assignments a using public.profiles t
    where a.student_id=target_student and t.id=a.teacher_id and (t.school_name=school_row.name or t.school_name is null);
    if entry->>'status'='placed' then
      chosen_teacher := (entry->>'teacherId')::uuid;
      chosen_grade := (entry->>'grade')::integer;
      chosen_section := btrim(entry->>'section');
      select t.class_code into destination_code from public.profiles t where t.id=chosen_teacher;
      update public.profiles set teacher_id=chosen_teacher::text,class_code=destination_code,grade_level=chosen_grade,
        section=chosen_section,school_name=school_row.name,school=school_row.name,updated_at=now() where id=target_student;
      insert into lq_private.teacher_assignments values(target_student,chosen_teacher) on conflict do nothing;
    else
      update public.profiles set teacher_id=null,class_code=null,updated_at=now() where id=target_student;
    end if;
  end loop;
  update lq_private.school_year_rollovers set activated_at=now(),previous_classes=archived_classes where id=saved.id;
  insert into lq_private.school_governance_audit(school_id,actor_id,action,note)
  values(school_row.id,auth.uid(),'school_year_activated',format('%s–%s',saved.start_year,saved.start_year+1));
end $$;

revoke all on function lq_private.sync_enrollment(uuid),lq_private.track_enrollment(),lq_private.rollover_roster(text),lq_private.rollover_roster_signature(text) from public,anon,authenticated;
revoke all on function public.save_classroom_student(uuid,jsonb),public.school_year_dashboard(uuid),
  public.save_school_year(integer,date,jsonb,jsonb,integer),public.activate_school_year(integer),public.school_year_archived_roster(integer) from public,anon,authenticated;
grant execute on function public.save_classroom_student(uuid,jsonb),public.school_year_dashboard(uuid),
  public.save_school_year(integer,date,jsonb,jsonb,integer),public.activate_school_year(integer),public.school_year_archived_roster(integer) to authenticated;

create table if not exists lq_private.enrollment_history_rollout (
  singleton boolean primary key default true check(singleton),
  recorded_from timestamptz not null default now()
);
alter table lq_private.enrollment_history_rollout enable row level security;
revoke all on lq_private.enrollment_history_rollout from public,anon,authenticated;
insert into lq_private.enrollment_history_rollout default values on conflict do nothing;
create or replace function lq_private.enrollment_history_note(p_start timestamptz)
returns table(note text) language sql stable set search_path='' as $$
  select case when p_start < recorded_from
    then 'Enrollment before '||to_char(recorded_from at time zone 'Asia/Manila','YYYY-MM-DD')||
      ' is estimated from the roster at rollout. Earlier grade or school changes may be missing.'
    else 'Activity uses the grade, section and teacher recorded on the completion date.' end
  from lq_private.enrollment_history_rollout;
$$;
revoke all on function lq_private.enrollment_history_note(timestamptz) from public,anon,authenticated;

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
  ), histories as (
    select h.* from lq_private.enrollment_history h join grade_filter g on g.grade=h.grade
    where h.school_name=assigned_school_name
  ), activity_by_learner as (
    select b.period,r.student_id id,r.grade,q.games,a.activities
    from month_bounds b
    cross join lateral (
      select distinct h.student_id,h.grade from histories h
      where h.starts_at<b.ends and coalesce(h.ends_at,'infinity')>b.starts
    ) r
    cross join lateral (
      select count(*) games from public.quest_sessions q
      where q.user_id=r.student_id and q.finished_at>=b.starts and q.finished_at<b.ends
        and q.next_index=cardinality(q.question_ids)
        and exists (select 1 from histories h where h.student_id=r.student_id and h.grade=r.grade
          and q.finished_at>=h.starts_at and q.finished_at<coalesce(h.ends_at,'infinity'))
    ) q
    cross join lateral (
      select count(*) activities from lq_private.activity_completions a
      where a.student_id=r.student_id and a.completed_at>=b.starts and a.completed_at<b.ends
        and exists (select 1 from histories h where h.student_id=r.student_id and h.grade=r.grade
          and a.completed_at>=h.starts_at and a.completed_at<coalesce(h.ends_at,'infinity'))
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
  ), school_totals as (
    select period,count(distinct id) enrolled,
      count(distinct id) filter(where games>0) game_learners,
      count(distinct id) filter(where activities>0) activity_learners,
      count(distinct id) filter(where games>0 or activities>0) any_learners
    from activity_by_learner group by period
  ), report_groups as (
    select period,grade,state,enrolled::numeric,learners::numeric,games,activities from classified
    union all
    select c.period,null,
      case when bool_or(c.state='withheld') then 'withheld'
        when coalesce(max(t.enrolled),0)=0 then 'no_data' else 'available' end,
      coalesce(max(t.enrolled),0),
      coalesce(case p_kind when 'games' then max(t.game_learners)
        when 'activities' then max(t.activity_learners) else max(t.any_learners) end,0),
      sum(c.games),sum(c.activities)
    from classified c left join school_totals t on t.period=c.period group by c.period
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
    'grade',p_grade,'enrollment_history_note',(select note from lq_private.enrollment_history_note(selected_month::timestamp at time zone 'Asia/Manila')),
    'in_progress',selected_month=current_month,'generated_at',now(),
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
  -- Aggregate dated records by grade without duplicating learners with multiple assignments.
  with histories as (
    select h.* from lq_private.enrollment_history h where h.starts_at<end_at and coalesce(h.ends_at,'infinity')>start_at
      and h.grade between 7 and 10 and (p_grade is null or h.grade=p_grade) and (p_section is null or h.section=p_section)
  ), scope as (
    select distinct student_id,grade from histories
  ), counts as (
   select s.grade,count(*) participants,
    sum(case when p_kind='games' then (select count(*) from public.quest_sessions q
      where q.user_id=s.student_id and q.finished_at>=start_at and q.finished_at<end_at and q.next_index=cardinality(q.question_ids)
        and exists(select 1 from histories h where h.student_id=s.student_id and h.grade=s.grade
          and q.finished_at>=h.starts_at and q.finished_at<coalesce(h.ends_at,'infinity')))
    else (select count(*) from lq_private.activity_completions a where a.student_id=s.student_id
      and a.completed_at>=start_at and a.completed_at<end_at and exists(select 1 from histories h
        where h.student_id=s.student_id and h.grade=s.grade and a.completed_at>=h.starts_at and a.completed_at<coalesce(h.ends_at,'infinity')))
    end) records from scope s group by s.grade
  ) select coalesce(jsonb_agg(jsonb_build_object('grade',grade,'participants',participants,'records',case when participants>=5 then records else null end,'note',case when participants<5 then 'Withheld: fewer than 5 learners' else '' end) order by grade),'[]'::jsonb) into rows_data from counts;
  end if;
  result:=jsonb_build_object('scope','aggregate','school_name',assigned_name,'columns',jsonb_build_array(jsonb_build_object('key','grade','label','Grade'),jsonb_build_object('key','participants','label','Learners in scope'),jsonb_build_object('key','records','label','Monthly completed records'),jsonb_build_object('key','note','label','Privacy note')),'rows',rows_data,'total',jsonb_array_length(rows_data),'limited',false);
 else
  with scope as (
   select h.*,p.display_name from lq_private.enrollment_history h join public.profiles p on p.id=h.student_id
   where h.teacher_id=viewer.id and h.school_name is not distinct from coalesce(viewer.school_name,p.school_name)
    and h.starts_at<end_at and coalesce(h.ends_at,'infinity')>start_at
    and (p_grade is null or h.grade=p_grade) and (p_section is null or h.section=p_section)
  ), records as (
   select s.display_name student,s.grade,s.section,s.school_name school,q.module_id module,q.game_mode activity,q.difficulty,
    q.finished_at occurred_at,q.score correct_answers,cardinality(q.question_ids) questions
   from scope s join public.quest_sessions q on q.user_id=s.student_id
   where p_kind='games' and q.finished_at>=start_at and q.finished_at<end_at and q.next_index=cardinality(q.question_ids)
     and q.finished_at>=s.starts_at and q.finished_at<coalesce(s.ends_at,'infinity')
   union all
   select s.display_name,s.grade,s.section,s.school_name,split_part(a.activity_id,':',2),a.activity_id,null,a.completed_at,null,null
   from scope s join lq_private.activity_completions a on a.student_id=s.student_id
   where p_kind='activities' and a.completed_at>=start_at and a.completed_at<end_at
      and a.completed_at>=s.starts_at and a.completed_at<coalesce(s.ends_at,'infinity')
  ), bounded as (select * from records order by occurred_at,student limit 1000)
  select coalesce((select jsonb_agg(to_jsonb(b) order by b.occurred_at,b.student) from bounded b),'[]'::jsonb),(select count(*) from records) into rows_data,total_rows;
  result:=jsonb_build_object('scope','assigned-students','columns',jsonb_build_array(
   jsonb_build_object('key','student','label','Student'),jsonb_build_object('key','grade','label','Grade'),jsonb_build_object('key','section','label','Section'),jsonb_build_object('key','school','label','School'),jsonb_build_object('key','module','label','Module'),jsonb_build_object('key','activity','label','Activity / mode'),jsonb_build_object('key','difficulty','label','Difficulty'),jsonb_build_object('key','occurred_at','label','Completed (Philippine time)')) || case when p_kind='games' then jsonb_build_array(jsonb_build_object('key','correct_answers','label','Correct answers'),jsonb_build_object('key','questions','label','Questions')) else '[]'::jsonb end,
   'rows',rows_data,'total',total_rows,'limited',total_rows>1000);
 end if;
 return result||jsonb_build_object('period',p_period,'kind',p_kind,'generated_at',now(),'timezone','Asia/Manila','grade',p_grade,'section',p_section,'notes',jsonb_build_array(
  (select note from lq_private.enrollment_history_note(start_at)),
  case when p_kind='games' then 'Completed server-graded games only; unfinished games and legacy quiz-result records are excluded to avoid double counting.' else 'Dated activity-completion events only. Undated legacy progress, badge totals and writing drafts are not assigned to a month.' end,
  'Dates use Philippine time. The start of the next month is excluded.'));
end $function$;

notify pgrst,'reload schema';
commit;
