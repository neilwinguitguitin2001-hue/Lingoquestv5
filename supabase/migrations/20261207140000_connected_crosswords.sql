create table lq_private.connected_crossword_rounds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id text not null,
  difficulty text not null,
  question_ids text[] not null check (cardinality(question_ids) = 5),
  started_at timestamptz not null default now(),
  deadline timestamptz not null
);
alter table lq_private.connected_crossword_rounds enable row level security;
create index connected_crossword_rounds_user on lq_private.connected_crossword_rounds(user_id, deadline);

create function public.quest_connected_start(p_user uuid, p_module text, p_difficulty text, p_questions jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  puzzle lq_private.connected_crossword_rounds%rowtype;
  question_ids text[];
  seconds integer;
begin
  if not exists (select 1 from public.profiles where id = p_user and role = 'student' and status = 'approved') then
    raise exception 'Approved student account required';
  end if;
  if not exists (select 1 from lq_private.lesson_completions where student_id = p_user and module_id = p_module) then
    raise exception 'Finish the lesson and mark it as complete before starting its quiz.';
  end if;
  seconds := case p_difficulty when 'easy' then 300 when 'moderate' then 360 when 'hard' then 450 end;
  if seconds is null or jsonb_array_length(p_questions) is distinct from 5 then
    raise exception 'The crossword could not be opened';
  end if;

  insert into public.quest_question_bank (id, module_id, game_mode, difficulty, pdf_file_id, pdf_sha256, pdf_page, payload)
  select q->>'id', p_module, 'crosswordGame', p_difficulty,
         q#>>'{source,fileId}', q#>>'{source,pdfSha256}', (q#>>'{source,page}')::integer, q
  from jsonb_array_elements(p_questions) q
  order by q->>'id'
  on conflict (id) do nothing;

  select array_agg(q->>'id' order by position) into question_ids
  from jsonb_array_elements(p_questions) with ordinality as entries(q, position);
  delete from lq_private.connected_crossword_rounds where user_id = p_user and deadline < now() - interval '1 day';
  insert into lq_private.connected_crossword_rounds (user_id, module_id, difficulty, question_ids, deadline)
  values (p_user, p_module, p_difficulty, question_ids, now() + make_interval(secs => seconds))
  returning * into puzzle;
  return jsonb_build_object('sessionId', puzzle.id, 'deadline', puzzle.deadline, 'secondsRemaining', seconds);
end;
$$;

create function public.quest_connected_submit(p_user uuid, p_session uuid, p_answers text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  puzzle lq_private.connected_crossword_rounds%rowtype;
  entry record;
  earned_score integer := 0;
  response text;
  correct boolean;
begin
  if not exists (select 1 from public.profiles where id = p_user and role = 'student' and status = 'approved') then
    raise exception 'Approved student account required';
  end if;
  select * into puzzle from lq_private.connected_crossword_rounds
  where id = p_session and user_id = p_user for update;
  if not found then raise exception 'This crossword round is unavailable'; end if;
  if exists (select 1 from public.quest_sessions where id = p_session and user_id = p_user and finished_at is not null) then
    return public.quest_finish(p_user, p_session);
  end if;
  if cardinality(p_answers) is distinct from 5 then raise exception 'Submit all five crossword entries'; end if;

  -- Publish a finished round atomically so legacy per-clue actions cannot reach the grid.
  insert into public.quest_sessions (id, user_id, module_id, game_mode, difficulty, question_ids, next_index, started_at)
  values (p_session, p_user, puzzle.module_id, 'crosswordGame', puzzle.difficulty, puzzle.question_ids, 5, puzzle.started_at);
  for entry in
    select choice.position, bank.id, bank.payload->>'answer' as answer
    from unnest(puzzle.question_ids) with ordinality choice(id, position)
    join public.quest_question_bank bank on bank.id = choice.id
    order by choice.position
  loop
    response := left(coalesce(p_answers[entry.position], ''), 12);
    -- Give the automatic timeout submission a short network grace period.
    correct := now() <= puzzle.deadline + interval '5 seconds' and response <> '' and
      lq_private.quest_answer_value('crosswordGame', response) = lq_private.quest_answer_value('crosswordGame', entry.answer);
    insert into public.quest_answers (session_id, question_index, question_id, submitted_answer, correct)
    values (p_session, entry.position - 1, entry.id, response, correct);
    if correct then
      earned_score := earned_score + 1;
      perform public.quest_credit(p_user, 'correct:' || entry.id, 5);
    end if;
  end loop;
  update public.quest_sessions set score = earned_score where id = p_session;
  return public.quest_finish(p_user, p_session);
end;
$$;

revoke all on function public.quest_connected_start(uuid, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.quest_connected_submit(uuid, uuid, text[]) from public, anon, authenticated;
grant execute on function public.quest_connected_start(uuid, text, text, jsonb) to service_role;
grant execute on function public.quest_connected_submit(uuid, uuid, text[]) to service_role;
