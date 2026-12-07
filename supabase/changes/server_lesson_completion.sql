-- Deploy before the web client starts recording lessons with complete_student_lesson.
-- Keep the current quest gate during the transition for already-open browser sessions.
create table if not exists lq_private.lesson_completions (
  student_id uuid not null references public.profiles(id) on delete cascade,
  module_id text not null,
  completed_at timestamptz not null default now(),
  legacy boolean not null default false,
  primary key (student_id, module_id)
);
alter table lq_private.lesson_completions enable row level security;
revoke all on lq_private.lesson_completions from public, anon, authenticated;

-- Preserve existing lesson access, while marking historical progress as legacy.
insert into lq_private.lesson_completions (student_id, module_id, legacy)
select p.user_id, lesson.key, true
from public.student_progress p
join public.profiles student on student.id=p.user_id and student.role='student'
cross join lateral jsonb_each(
  case when jsonb_typeof(p.progress_by_module)='object' then p.progress_by_module else '{}'::jsonb end
) lesson
where (lesson.value->>'lessonCompleted'='true' or lesson.value->>'isBridgeRestored'='true'
    or p.completed_quests ? lesson.key)
  and exists (select 1 from public.quest_question_bank q where q.module_id=lesson.key)
on conflict do nothing;

insert into lq_private.lesson_completions (student_id, module_id, completed_at, legacy)
select q.user_id, q.module_id, min(q.finished_at), true
from public.quest_sessions q
join public.profiles student on student.id=q.user_id and student.role='student'
where q.finished_at is not null
group by q.user_id, q.module_id
on conflict do nothing;

create or replace function public.complete_student_lesson(p_module text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  viewer_id uuid := auth.uid();
  progress public.student_progress%rowtype;
  module_progress jsonb;
  completion_time timestamptz;
  new_award boolean;
begin
  -- Historical profiles may have cross-grade recommendations. Use the published
  -- catalog for validation while preserving that existing functionality.
  if viewer_id is null or not exists (
    select 1 from public.profiles p where p.id=viewer_id and p.role='student' and p.status='approved'
  ) then raise exception 'Approved student access required' using errcode='42501'; end if;
  if p_module is null or length(p_module) not between 1 and 160 or not exists (
    select 1 from public.quest_question_bank q where q.module_id=p_module
  ) then raise exception 'Lesson is unavailable' using errcode='22023'; end if;

  insert into public.student_progress (user_id) values (viewer_id) on conflict (user_id) do nothing;
  select * into strict progress from public.student_progress p where p.user_id=viewer_id for update;
  module_progress := progress.progress_by_module->p_module;
  if jsonb_typeof(module_progress) is distinct from 'object' then module_progress := '{}'::jsonb; end if;

  insert into lq_private.lesson_completions as c (student_id,module_id)
  values (viewer_id,p_module)
  on conflict (student_id,module_id) do nothing
  returning c.completed_at into completion_time;
  new_award := found and module_progress->>'lessonCompleted' is distinct from 'true'
    and module_progress->>'isBridgeRestored' is distinct from 'true'
    and not coalesce(progress.completed_quests ? p_module,false);
  if completion_time is null then
    select c.completed_at into strict completion_time from lq_private.lesson_completions c
    where c.student_id=viewer_id and c.module_id=p_module;
  end if;

  module_progress := jsonb_build_object(
    'moduleId',p_module,'isBridgeRestored',false,'bestScorePercent',0,'attemptsCount',0,
    'completedDifficulties','[]'::jsonb,'quizHistory','[]'::jsonb,
    'lastAttemptDate',to_char(completion_time at time zone 'Asia/Manila','YYYY-MM-DD')
  ) || module_progress || jsonb_build_object('lessonCompleted',true);

  update public.student_progress p
  set xp=coalesce(p.xp,0)+case when new_award then 50 else 0 end,
      badges=case when coalesce(p.badges,'[]'::jsonb) ? 'first_lesson'
        then p.badges else coalesce(p.badges,'[]'::jsonb)||jsonb_build_array('first_lesson') end,
      progress_by_module=jsonb_set(coalesce(p.progress_by_module,'{}'::jsonb),array[p_module],module_progress,true),
      updated_at=now()
  where p.user_id=viewer_id
  returning p.* into progress;
  return jsonb_build_object('xp',progress.xp,'badges',progress.badges,'moduleProgress',module_progress);
end $$;

revoke all on function public.complete_student_lesson(text) from public, anon, authenticated;
grant execute on function public.complete_student_lesson(text) to authenticated;
