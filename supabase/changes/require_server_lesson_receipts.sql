-- Apply after the web client with lesson-recovery handling is live.
-- Snapshot completions recorded by older tabs since the first migration.
insert into lq_private.lesson_completions (student_id,module_id,legacy)
select distinct p.user_id, historical.module_id, true
from public.student_progress p
join public.profiles student on student.id=p.user_id and student.role='student'
cross join lateral (
  select m.key as module_id
  from jsonb_each(case when jsonb_typeof(p.progress_by_module)='object'
    then p.progress_by_module else '{}'::jsonb end) m
  where m.value->>'lessonCompleted'='true' or m.value->>'isBridgeRestored'='true'
  union
  select jsonb_array_elements_text(case when jsonb_typeof(p.completed_quests)='array'
    then p.completed_quests else '[]'::jsonb end)
) historical
where exists (select 1 from public.quest_question_bank q where q.module_id=historical.module_id)
on conflict do nothing;

create or replace function public.quest_require_lesson_completion()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if not exists (
    select 1 from lq_private.lesson_completions completed
    where completed.student_id=new.user_id and completed.module_id=new.module_id
  ) then
    raise exception 'Finish the lesson and mark it as complete before starting its quiz.'
      using errcode='P0001';
  end if;
  return new;
end $$;

-- The existing quest_sessions trigger already calls this signature.
revoke all on function public.quest_require_lesson_completion() from public, anon, authenticated;
