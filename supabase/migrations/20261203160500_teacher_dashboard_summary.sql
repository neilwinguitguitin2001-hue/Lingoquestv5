CREATE OR REPLACE FUNCTION public.privacy_bootstrap() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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
 if me->>'role' = 'teacher' then
   -- Dashboard analytics need module summaries. Audit full reports when explicitly opened.
   select coalesce(jsonb_agg(jsonb_build_object(
     'student', jsonb_build_object('id', p.id, 'name', p.display_name,
       'grade', p.grade_level, 'teacher_id', auth.uid()),
     'progress', coalesce(jsonb_build_object(
       'xp', sp.xp, 'badges', sp.badges, 'completed_quests', sp.completed_quests,
       'progress_by_module', sp.progress_by_module
     ), '{}'::jsonb)
   ) order by p.id), '[]'::jsonb) into students
   from lq_private.teacher_assignments a
   join public.profiles p on p.id = a.student_id and p.role = 'student'
   left join public.student_progress sp on sp.user_id = p.id
   where a.teacher_id = auth.uid() and lq_private.can_read_performance(p.id);
 else
   select coalesce(jsonb_agg(public.privacy_individual_report(p.id)), '[]'::jsonb) into students
   from public.profiles p where p.role = 'student' and lq_private.can_read_performance(p.id);
 end if;
 return jsonb_build_object('profile',me,'students',students);
end $$;
