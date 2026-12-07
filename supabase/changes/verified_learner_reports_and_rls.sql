create index if not exists quest_sessions_user_finished
  on public.quest_sessions (user_id, finished_at desc, id)
  where finished_at is not null;

create or replace function public.privacy_individual_report(p_student uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  if not lq_private.can_read_performance(p_student) then
    raise exception 'Record is not available' using errcode='42501';
  end if;

  select jsonb_build_object(
    'student', jsonb_build_object(
      'id', p.id, 'name', p.display_name, 'grade', p.grade_level,
      'teacher_id', case when exists (
        select 1 from lq_private.teacher_assignments a
        where a.student_id=p.id and a.teacher_id=auth.uid()
      ) then auth.uid()::text else null end
    ),
    'progress', coalesce((
      select jsonb_build_object(
        'xp', s.xp, 'badges', s.badges, 'completed_quests', s.completed_quests,
        'progress_by_module', s.progress_by_module
      )
      from public.student_progress s where s.user_id=p.id
    ), '{}'::jsonb),
    'quiz_results', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'quest_id', q.module_id, 'score', q.score,
        'total', cardinality(q.question_ids),
        'percentage', round(100.0*q.score/cardinality(q.question_ids))::integer,
        'created_at', q.finished_at
      ) order by q.finished_at desc, q.id)
      from public.quest_sessions q
      where q.user_id=p.id and q.finished_at is not null and cardinality(q.question_ids)>0
    ), '[]'::jsonb)
  ) into result
  from public.profiles p where p.id=p_student and p.role='student';

  if result is null then raise exception 'Record is not available' using errcode='42501'; end if;
  insert into lq_private.performance_access_log(viewer_id, student_id) values (auth.uid(), p_student);
  return result;
end $$;

-- The current quest service writes verified attempts to quest_sessions.
revoke insert, update, delete on public.quiz_results from public, anon, authenticated;
drop policy if exists quiz_self_insert on public.quiz_results;

-- The existing privacy rule is already both a permissive allow and a restrictive gate.
drop policy if exists quiz_self_read on public.quiz_results;
drop policy if exists progress_self_read on public.student_progress;

alter policy privacy_profile_self on public.profiles
  using (id=(select auth.uid())) with check (id=(select auth.uid()));

alter policy privacy_answer_gate on public.quest_answers using (
  exists (select 1 from public.quest_sessions s
    where s.id=quest_answers.session_id and s.user_id=(select auth.uid()))
);

alter policy privacy_powerup_gate on public.quest_powerup_uses using (
  exists (select 1 from public.quest_sessions s
    where s.id=quest_powerup_uses.session_id and s.user_id=(select auth.uid()))
);
