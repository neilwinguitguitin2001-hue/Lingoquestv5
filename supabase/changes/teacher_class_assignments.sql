begin;

create table if not exists lq_private.teacher_class_setup (
  teacher_id uuid primary key references public.profiles(id) on delete cascade
);
create table if not exists lq_private.teacher_classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references lq_private.teacher_class_setup(teacher_id) on delete cascade,
  grade integer not null check (grade between 7 and 10),
  section text not null check (length(section) <= 80 and section = btrim(section))
);
create unique index if not exists teacher_classes_grade_section
  on lq_private.teacher_classes(teacher_id, grade, lower(section));
alter table lq_private.teacher_class_setup enable row level security;
alter table lq_private.teacher_classes enable row level security;
revoke all on lq_private.teacher_class_setup, lq_private.teacher_classes from public, anon, authenticated;

-- Include pending applications so confirming or moving a class never strands its applicants.
create or replace function lq_private.teacher_class_roster(p_teacher uuid)
returns setof public.profiles language sql stable set search_path='' as $$
  select p.* from public.profiles p
  where p.role='student' and p.status in ('approved','pending','suspended') and (
    (p.status='pending' and p.teacher_id=p_teacher::text) or exists (
      select 1 from lq_private.teacher_assignments a where a.student_id=p.id and a.teacher_id=p_teacher
    )
  );
$$;

create or replace function lq_private.teacher_class_list(p_teacher uuid)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'configured',exists(select 1 from lq_private.teacher_class_setup where teacher_id=p_teacher),
    'suggested',coalesce((select jsonb_agg(to_jsonb(r) order by r.grade,r.section) from (
      select p.grade_level grade,min(btrim(coalesce(p.section,''))) section,count(*) learners
      from lq_private.teacher_class_roster(p_teacher) p where p.grade_level between 7 and 10
      group by p.grade_level,lower(btrim(coalesce(p.section,'')))
    ) r),'[]'::jsonb),
    'classes',coalesce((select jsonb_agg(jsonb_build_object(
      'id',c.id,'grade',c.grade,'section',c.section,'learners',
      (select count(*) from lq_private.teacher_class_roster(p_teacher) p
        where p.grade_level=c.grade and lower(btrim(coalesce(p.section,'')))=lower(c.section))
    ) order by c.grade,c.section) from lq_private.teacher_classes c where c.teacher_id=p_teacher),'[]'::jsonb)
  );
$$;

create or replace function public.teaching_assignments(p_teacher uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare principal_school_name text := lq_private.principal_school(auth.uid());
begin
  if p_teacher is null then
    if principal_school_name is null then raise exception 'School staff access required' using errcode='42501'; end if;
    return coalesce((select jsonb_object_agg(t.id,lq_private.teacher_class_list(t.id))
      from public.profiles t where t.school_name=principal_school_name and t.role='teacher' and t.status='approved'),'{}'::jsonb);
  end if;
  if not exists (
    select 1 from public.profiles t where t.id=p_teacher and t.role='teacher' and t.status='approved'
      and (t.id=auth.uid() or t.school_name=lq_private.principal_school(auth.uid()))
  ) then raise exception 'Teacher assignments are unavailable' using errcode='42501'; end if;
  return lq_private.teacher_class_list(p_teacher);
end $$;

-- A class code returns enrollment choices only. It exposes no staff or learner records.
create or replace function public.class_code_enrollment(p_code text)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('school',p.school_name,'configured',s.teacher_id is not null,
    'classes',coalesce((select jsonb_agg(jsonb_build_object('grade',c.grade,'section',c.section)
      order by c.grade,c.section) from lq_private.teacher_classes c where c.teacher_id=p.id),'[]'::jsonb))
  from public.profiles p
  left join lq_private.teacher_class_setup s on s.teacher_id=p.id
  where p.role='teacher' and p.status='approved'
    and upper(p.class_code)=upper(btrim(p_code)) and length(btrim(p_code)) between 4 and 40;
$$;

create or replace function public.save_teaching_assignments(p_teacher uuid,p_classes jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare school_id uuid;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  select s.id into school_id
  from public.profiles t join lq_private.schools s on s.name=t.school_name
  where t.id=p_teacher and t.role='teacher' and t.status='approved'
    and t.school_name=lq_private.principal_school(auth.uid());
  if school_id is null then raise exception 'Teacher assignments are unavailable' using errcode='42501'; end if;
  if jsonb_typeof(p_classes) is distinct from 'array' then raise exception 'Choose valid grades and sections'; end if;
  if jsonb_array_length(p_classes)>80 or exists(
    select 1 from jsonb_array_elements(p_classes) j
    where coalesce(j->>'grade','') !~ '^(7|8|9|10)$' or j->>'section' is null or length(btrim(j->>'section'))>80
  ) then raise exception 'Choose valid grades and sections'; end if;
  if exists (
    select 1 from lq_private.teacher_class_roster(p_teacher) p where not exists (
      select 1 from jsonb_array_elements(p_classes) j where j->>'grade'=p.grade_level::text
        and lower(btrim(j->>'section'))=lower(btrim(coalesce(p.section,'')))
    )
  ) then raise exception 'Keep classes with students or pending applications. Transfer the class first.'; end if;

  insert into lq_private.teacher_class_setup values(p_teacher) on conflict do nothing;
  delete from lq_private.teacher_classes c where c.teacher_id=p_teacher and not exists (
    select 1 from jsonb_array_elements(p_classes) j where j->>'grade'=c.grade::text
      and lower(btrim(j->>'section'))=lower(c.section)
  );
  insert into lq_private.teacher_classes(teacher_id,grade,section)
  select p_teacher,(j->>'grade')::int,btrim(j->>'section') from jsonb_array_elements(p_classes) j
  on conflict do nothing;
  insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action,note)
  values(school_id,auth.uid(),p_teacher,'teaching_assignments_saved',left(p_classes::text,500));
end $$;

create or replace function public.approve_teacher_with_classes(p_teacher uuid,p_note text,p_classes jsonb)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform public.review_registration(p_teacher,'approve',null,'{}'::jsonb,p_note);
  perform public.save_teaching_assignments(p_teacher,p_classes);
end $$;

create or replace function public.transfer_teaching_class(p_class uuid,p_to uuid,p_expected integer)
returns void language plpgsql security definer set search_path='' as $$
declare
  classroom lq_private.teacher_classes%rowtype;
  principal_school_name text;
  destination_code text;
  affected uuid[];
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  principal_school_name := lq_private.principal_school(auth.uid());
  select c.* into classroom from lq_private.teacher_classes c join public.profiles t on t.id=c.teacher_id
    where c.id=p_class and t.school_name=principal_school_name and t.role='teacher';
  select t.class_code into destination_code from public.profiles t
    where t.id=p_to and t.school_name=principal_school_name and t.role='teacher' and t.status='approved';
  if classroom.id is null or destination_code is null or classroom.teacher_id=p_to then
    raise exception 'Choose another approved teacher at this school' using errcode='42501';
  end if;
  select array(select p.id from lq_private.teacher_class_roster(classroom.teacher_id) p
    where p.grade_level=classroom.grade and lower(btrim(coalesce(p.section,'')))=lower(classroom.section)) into affected;
  if cardinality(affected) is distinct from p_expected then
    raise exception 'The enrollment count changed. Refresh before transferring.';
  end if;
  if not exists(select 1 from lq_private.teacher_class_setup where teacher_id=p_to) then
    raise exception 'Confirm the receiving teacher’s assignments before transferring.';
  end if;
  insert into lq_private.teacher_classes(teacher_id,grade,section)
    values(p_to,classroom.grade,classroom.section) on conflict do nothing;
  insert into lq_private.teacher_assignments(student_id,teacher_id)
    select a.student_id,p_to from lq_private.teacher_assignments a
    where a.teacher_id=classroom.teacher_id and a.student_id=any(affected) on conflict do nothing;
  delete from lq_private.teacher_assignments a where a.teacher_id=classroom.teacher_id and a.student_id=any(affected);
  update public.profiles p set teacher_id=p_to::text,class_code=destination_code,updated_at=now()
    where p.id=any(affected);
  delete from lq_private.teacher_classes where id=p_class;
  insert into lq_private.school_governance_audit(school_id,actor_id,subject_id,action,note)
    select s.id,auth.uid(),classroom.teacher_id,'teaching_class_transferred',
      format('Grade %s %s transferred to %s (%s students and applications)',
        classroom.grade,classroom.section,p_to,cardinality(affected))
    from lq_private.schools s where s.name=principal_school_name;
end $$;

-- Existing teachers retain their roster and enrollment flow until the principal confirms their classes.
create or replace function lq_private.enforce_student_teaching_class()
returns trigger language plpgsql security definer set search_path='' as $$
declare teacher public.profiles%rowtype; section_name text;
begin
  if new.role<>'student' or new.status not in ('approved','pending') or new.teacher_id is null then return new; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('lq-school-governance',0));
  select p.* into teacher from public.profiles p where p.id::text=new.teacher_id and p.role='teacher';
  if exists(select 1 from lq_private.teacher_class_setup where teacher_id=teacher.id) then
    select c.section into section_name from lq_private.teacher_classes c
    where c.teacher_id=teacher.id and c.grade=new.grade_level and lower(c.section)=lower(btrim(coalesce(new.section,'')));
    if not found then raise exception 'Choose a grade and section assigned to this teacher'; end if;
    if tg_op='INSERT' and teacher.status<>'approved' then raise exception 'This teacher is unavailable for registration'; end if;
    new.section:=section_name;
    new.school_name:=teacher.school_name;
    new.school:=teacher.school_name;
  end if;
  return new;
end $$;

drop trigger if exists enforce_student_teaching_class on public.profiles;
create trigger enforce_student_teaching_class before insert or update of teacher_id,grade_level,section,status,school_name
  on public.profiles for each row execute function lq_private.enforce_student_teaching_class();

revoke all on function public.teaching_assignments(uuid),public.class_code_enrollment(text),
  public.save_teaching_assignments(uuid,jsonb),public.approve_teacher_with_classes(uuid,text,jsonb),
  public.transfer_teaching_class(uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.teaching_assignments(uuid),public.save_teaching_assignments(uuid,jsonb),
  public.approve_teacher_with_classes(uuid,text,jsonb),public.transfer_teaching_class(uuid,uuid,integer) to authenticated;
grant execute on function public.class_code_enrollment(text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
