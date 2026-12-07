create table lq_private.quiz_reward_modules (
  module_id text primary key,
  title text not null,
  grade integer not null check (grade between 7 and 10),
  quarter integer not null check (quarter between 1 and 4)
);
alter table lq_private.quiz_reward_modules enable row level security;
revoke all on lq_private.quiz_reward_modules from public, anon, authenticated;

-- Canonical titles and grade/quarter values from src/data/curriculum/pdf.
insert into lq_private.quiz_reward_modules (module_id, title, grade, quarter) values
  ('g10-q1-m1', 'Information Gathering for through Listening for Everyday Life Usage', 10, 1),
  ('g10-q1-m2', 'Determining the Effect of Textual Aids on the Understanding of a Text', 10, 1),
  ('g10-q1-m3', 'The Writer’s Purpose', 10, 1),
  ('g10-q1-m4', 'Movies vs. Texts', 10, 1),
  ('g10-q1-m5', 'Evaluating Information Sources (Print Vs. Web)', 10, 1),
  ('g10-q1-m6', 'Analytical Listening in Problem Solving', 10, 1),
  ('g10-q1-m7', 'Making Judgements about a Range of Texts', 10, 1),
  ('g10-q1-m8', 'Evaluating Spoken Texts', 10, 1),
  ('g10-q2-m1', 'Language of Research, Campaigns and Advocacies', 10, 2),
  ('g10-q2-m2', 'Connecting Ideas using Conjunctions in an Argumentative Text', 10, 2),
  ('g10-q2-m3', 'Formulating a Statement of Opinion or Assertion', 10, 2),
  ('g10-q2-m4', 'Argumentative Texts: Modal Verbs and Modal Adverbs', 10, 2),
  ('g10-q2-m5', 'Formulating Claims of Fact, Policy and Value', 10, 2),
  ('g10-q2-m6', 'Rhetorical Questions', 10, 2),
  ('g10-q2-m7', 'Multimodal and Its Elements', 10, 2),
  ('g10-q2-m8', 'Deliver a Prepared or Impromptu on an Issue Employing the Techniques in Public Speaking', 10, 2),
  ('g10-q3-m1', 'Argumentative Essay', 10, 3),
  ('g10-q3-m2a', 'Using Informative Writing Techniques', 10, 3),
  ('g10-q3-m2b', 'Using a Variety of Persuasive and Argumentative Writing Techniques', 10, 3),
  ('g10-q3-m3', 'Compose an Independent Critique', 10, 3),
  ('g10-q3-m4', 'Critiquing a Literary Selection: Formalist Approach', 10, 3),
  ('g10-q4-m1', 'Distinguish Technical Terms Used in Research', 10, 4),
  ('g10-q4-m2', 'Technical and Operational Definitions', 10, 4),
  ('g10-q4-m3', 'Giving Expanded Definitions of Words', 10, 4),
  ('g7-q1-m1', 'Analogy', 7, 1),
  ('g7-q1-m2', 'Genres of Viewing', 7, 1),
  ('g7-q1-m3', 'Active and Passive Voices', 7, 1),
  ('g7-q1-m4', 'Simple Past Tense', 7, 1),
  ('g7-q1-m5', 'Past Perfect Tense', 7, 1),
  ('g7-q1-m6', 'Direct and Reported Speeches', 7, 1),
  ('g7-q1-m7', 'Using Phrases Appropriately and Meaningfully', 7, 1),
  ('g7-q1-m8', 'Using Clauses Appropriately and Meaningfully', 7, 1),
  ('g7-q1-m9', 'Using Sentences Appropriately and Meaningfully', 7, 1),
  ('g7-q1-m10', 'READING STYLES FOR ONE’S PURPOSE', 7, 1),
  ('g7-q2-m1', 'Use Listening Strategies Based on Purpose, Familiarity with the Topic and Levels of Difficulty of Short Texts Listened to', 7, 2),
  ('g7-q2-m2', 'THE SEARCH ENGINE', 7, 2),
  ('g7-q2-m3', 'Information Sources', 7, 2),
  ('g7-q2-m4', 'Extracting Information using a Summary, a Precis and Paraphrase', 7, 2),
  ('g7-q2-m7', 'Linear and Non-Linear Texts', 7, 2),
  ('g7-q3-m1', 'Multimedia Resources for Oral Communication', 7, 3),
  ('g7-q3-m2', 'Basic Factors of Delivery', 7, 3),
  ('g7-q3-m3', 'Recognizing My Strength', 7, 3),
  ('g7-q3-m4', 'Express One’s Beliefs/Convictions Based on a Material Viewed', 7, 3),
  ('g7-q3-m5', 'Cite Evidence to Support a General Statement', 7, 3),
  ('g7-q3-m6', 'Statements of Fact and Opinion', 7, 3),
  ('g7-q3-m7', 'Asking Wh-Questions', 7, 3),
  ('g7-q4-m1', 'The Features of Academic Writing', 7, 4),
  ('g7-q4-m2', 'Strategies for Effective Interpersonal Communication (Conversation, Dialogue, Interview)', 7, 4),
  ('g7-q4-m3', 'Determine the Worth of Ideas Mentioned in the Text Listened to', 7, 4),
  ('g7-q4-m4', 'Determining the Truthfulness and Accuracy of the Materials Viewed', 7, 4),
  ('g7-q4-m5', 'Discover The Conflicts Presented in Literary Selections And The Need To Resolve This Conflicts In Non-Violent Ways', 7, 4),
  ('g7-q4-m6', 'Discover Literature as a Tool to Assert One’s Unique Identity and to Better Understand Other People', 7, 4),
  ('g7-q4-m7', 'Discover Through Philippine Literature The Need To Work Cooperatively And Responsibly In Today’s Global Village', 7, 4),
  ('g7-q4-m8', 'Informative Essay', 7, 4),
  ('g8-q1-m1', 'Determining Meaning of Words and Expressions', 8, 1),
  ('g8-q1-m2', 'Using Conventions in Citing Sources', 8, 1),
  ('g8-q1-m3', 'Use of Modal Verbs, Nouns, and Adverbs', 8, 1),
  ('g8-q1-m4', 'Using Transition Signals', 8, 1),
  ('g8-q1-m5', 'Expressing Emotional Response And Reactions To An Issue To Persuade Using A Range Of Verbs, Adjectives, And Adverbs', 8, 1),
  ('g8-q2-m1', 'Explaining Visual-Verbal Relationships', 8, 2),
  ('g8-q2-m2', 'Opinion-Marking Signals', 8, 2),
  ('g8-q2-m3', 'Compare and Contrast Same Topic in Different Multimodal Texts', 8, 2),
  ('g8-q2-m4', 'Comparing and Contrasting Own Opinions', 8, 2),
  ('g8-q2-m5', 'Analyzing Messages Conveyed in a Text', 8, 2),
  ('g8-q3-m1', 'Examining Biases', 8, 3),
  ('g8-q3-m2', 'Using Propaganda Techniques', 8, 3),
  ('g8-q3-m3', 'Determining Various Social, Moral, and Economic Issues Discussed in Text Listened to', 8, 3),
  ('g8-q3-m4', 'Analyzing Literature as a Mirror to a Shared Heritage', 8, 3),
  ('g8-q3-m5', 'Using Cohesive Devices', 8, 3),
  ('g8-q3-m6', 'Using Parallel Structures', 8, 3),
  ('g8-q4-m1', 'Using Appropriate Grammatical Signals or Expressions to Each Pattern of Idea Development', 8, 4),
  ('g8-q4-m2', 'Expanding the Content of an Outline Using Notes from Primary and Secondary Sources', 8, 4),
  ('g8-q4-m3', 'Synthesizing Information', 8, 4),
  ('g8-q4-m4', 'Composing an Effective Paragraph', 8, 4),
  ('g8-q4-m5', 'Developing Paragraphs that Illustrate Text Types', 8, 4),
  ('g8-q4-m6', 'Delivering A Self-Composed Speech', 8, 4),
  ('g9-q1-w1', 'Expressing Permission, Obligation, and Prohibition Using Modals', 9, 1),
  ('g9-q1-w2', 'Using Conditionals in Expressing Arguments (Zero-Conditional Sentences)', 9, 1),
  ('g9-q1-w3', 'Using Conditionals in Expressing Arguments (First Conditional Sentences)', 9, 1),
  ('g9-q1-w4', 'Using Conditionals to Express Arguments (Second Conditional Sentences)', 9, 1),
  ('g9-q1-w5', 'Using Conditionals to Express Arguments (Third Conditional Sentences)', 9, 1),
  ('g9-q1-w6', 'Using Conditionals to Express Arguments (Zero, First, Second and Third Conditionals)', 9, 1),
  ('g9-q1-w7', 'Employing Appropriate Communicative Styles for Various Situations (Part 1)', 9, 1),
  ('g9-q1-w8', 'Employing Appropriate Communicative Styles for Various Situations (Part 2)', 9, 1),
  ('g9-q2-m1', 'Making Connections Between Texts to Particular Social Issues, Concerns, or Dispositions in Real Life', 9, 2),
  ('g9-q2-m2', 'Analyzing Literature as a Means of Understanding the World', 9, 2),
  ('g9-q3-w1', 'Differentiating Biases From Prejudices', 9, 3),
  ('g9-q3-w2', 'Determining The Relevance And The Truthfulness Of The Ideas Presented In The Material Viewed', 9, 3),
  ('g9-q3-w3', 'Determining The Relevance And The Truthfulness Of Ideas Presented In The Materials Viewed', 9, 3),
  ('g9-q3-w4-5', 'Determining The Relevance And The Truthfulness Of The Ideas Presented In The Materials Viewed', 9, 3),
  ('g9-q3-w6', 'Judging The Validity Of The Evidence Listened To', 9, 3),
  ('g9-q3-w7', 'Judging The Validity Of The Evidence Listened To', 9, 3),
  ('g9-q3-w8', 'Judge The Validity Of The Evidence Listened To', 9, 3),
  ('g9-q4-m1', 'Modals and Uses of Words to Express Evaluation', 9, 4),
  ('g9-q4-m2', 'Relate Text Content to Particular Social Issues, Concerns, or Dispositions in Real-life', 9, 4),
  ('g9-q4-m3', 'Analyzing a Story in Terms of its Elements', 9, 4),
  ('g9-q4-m4', 'Judge The Relevance and Worth of Ideas, Soundness of Author’s Reasoning and the Effectiveness of the Presentation', 9, 4),
  ('g9-q4-m5', 'Listen to Create Value Judgment on Critical Issues that Demand Sound Analysis and Call for Prompt Actions', 9, 4),
  ('g9-q4-m6', 'Analytical Listening to Make Predictions and Projections', 9, 4),
  ('g9-q4-m7', 'Differentiating Bias and Prejudice', 9, 4),
  ('g9-q4-m8', 'Making Generalization', 9, 4),
  ('g9-q4-m9', 'Determine the Relevance and Truthfulness of the Ideas Presented in the Material Viewed', 9, 4),
  ('g9-q4-m11', 'Explain How Elements Specific to Full Length Plays Build its Theme', 9, 4),
  ('g9-q4-m12', 'Use Varied Verbal and Non-Verbal Communication Strategies When Performing in a Full Length Play', 9, 4),
  ('g9-q4-m13', 'Produce the Sound of English Effectively When Delivering Lines in a Full-Length Play', 9, 4),
  ('g9-q4-m14', 'Use Appropriate Suprasegmental: Pitch, Stress, Juncture & Intonation', 9, 4);

create table lq_private.quiz_reward_rollout (
  started_at timestamptz not null
);
insert into lq_private.quiz_reward_rollout values (now());
alter table lq_private.quiz_reward_rollout enable row level security;
revoke all on lq_private.quiz_reward_rollout from public, anon, authenticated;

create table lq_private.quiz_rewards (
  session_id uuid primary key references public.quest_sessions(id) on delete cascade,
  points integer not null check (points >= 0),
  badges jsonb not null,
  bridge_restored boolean not null
);
alter table lq_private.quiz_rewards enable row level security;
revoke all on lq_private.quiz_rewards from public, anon, authenticated;

-- Capture the speed bonus at the same boundary as the verified answer.
alter table public.quest_answers add column speed_xp integer
  check (speed_xp between 0 and 25);

create function lq_private.capture_quiz_answer_speed()
returns trigger language plpgsql set search_path='' as $$
declare deadline timestamptz;
begin
  select s.question_deadline into deadline from public.quest_sessions s where s.id=new.session_id;
  new.speed_xp := case when new.correct and deadline is not null
    then greatest(0,least(25,floor(ceil(extract(epoch from deadline-now()))/2)::integer))
    else 0 end;
  return new;
end $$;
revoke all on function lq_private.capture_quiz_answer_speed() from public, anon, authenticated;
create trigger capture_quiz_answer_speed before insert on public.quest_answers
for each row execute function lq_private.capture_quiz_answer_speed();

create function lq_private.settle_quiz_reward(p_student uuid, p_session uuid)
returns jsonb language plpgsql set search_path='' as $$
declare
  game public.quest_sessions%rowtype;
  progress public.student_progress%rowtype;
  module lq_private.quiz_reward_modules%rowtype;
  reward lq_private.quiz_rewards%rowtype;
  module_progress jsonb;
  completed_difficulties jsonb;
  attempt jsonb;
  account_grade integer;
  total integer;
  correct_answers integer;
  recorded_answers integer;
  speed_points integer;
  percentage integer;
  passed boolean;
begin
  select q.* into game from public.quest_sessions q
  where q.id=p_session and q.user_id=p_student and q.finished_at is not null
    and (q.finished_at >= (select min(started_at) from lq_private.quiz_reward_rollout)
         or exists (select 1 from lq_private.quiz_rewards r where r.session_id=q.id))
  for update;
  if not found then raise exception 'Finished quiz session is unavailable' using errcode='42501'; end if;

  select * into strict module from lq_private.quiz_reward_modules m where m.module_id=game.module_id;
  select grade_level into account_grade from public.profiles
  where id=p_student and role='student' and status='approved';
  if not found then raise exception 'Approved student access required' using errcode='42501'; end if;

  -- The row lock serializes XP and first-time badges across different quizzes.
  insert into public.student_progress (user_id) values (p_student) on conflict (user_id) do nothing;
  select * into strict progress from public.student_progress p where p.user_id=p_student for update;
  select * into reward from lq_private.quiz_rewards r where r.session_id=p_session;

  if not found then
    total := cardinality(game.question_ids);
    select count(*)::integer, count(*) filter (where a.correct)::integer,
           coalesce(sum(a.speed_xp) filter (where a.correct),0)::integer
      into recorded_answers, correct_answers, speed_points
    from public.quest_answers a where a.session_id=p_session;
    if total is null or total<1 or game.next_index<>total or recorded_answers<>total or game.score<>correct_answers then
      raise exception 'Quiz results could not be verified';
    end if;

    percentage := round(100.0*game.score/total)::integer;
    passed := percentage>=75;
    module_progress := coalesce(progress.progress_by_module->game.module_id,'{}'::jsonb);
    reward.bridge_restored := passed
      and module_progress->>'isBridgeRestored' is distinct from 'true'
      and not coalesce(progress.completed_quests ? game.module_id,false);
    reward.badges := '[]'::jsonb;
    reward.points := game.score * case game.difficulty when 'easy' then 100 when 'moderate' then 150 else 200 end + speed_points;
    if reward.bridge_restored then reward.points := reward.points+120; end if;
    if passed and not coalesce(progress.badges ? 'first_quiz_pass',false) then
      reward.points := reward.points+100;
      reward.badges := reward.badges||jsonb_build_array('first_quiz_pass');
    end if;
    if reward.bridge_restored and not coalesce(progress.badges ? 'bridge_builder_1',false) then
      reward.points := reward.points+120;
      reward.badges := reward.badges||jsonb_build_array('bridge_builder_1');
    end if;

    completed_difficulties := coalesce(module_progress->'completedDifficulties','[]'::jsonb);
    if not completed_difficulties ? game.difficulty then
      completed_difficulties := completed_difficulties||jsonb_build_array(game.difficulty);
    end if;
    attempt := jsonb_build_object(
      'id',game.id,'moduleId',game.module_id,'moduleTitle',module.title,
      'gradeLevel',module.grade,'quarter',module.quarter,'difficulty',game.difficulty,
      'gameModeFilter',game.game_mode,'score',game.score,'totalQuestions',total,
      'percentage',percentage,'passed',passed,'pointsEarned',reward.points,
      'timestamp',to_char(game.finished_at at time zone 'UTC','YYYY-MM-DD HH24:MI'),
      'isPersonalization',module.grade is distinct from account_grade
    );
    module_progress := module_progress||jsonb_build_object(
      'moduleId',game.module_id,'lessonCompleted',true,
      'isBridgeRestored',passed or coalesce(module_progress->>'isBridgeRestored'='true',false)
        or coalesce(progress.completed_quests ? game.module_id,false),
      'bestScorePercent',greatest(coalesce((module_progress->>'bestScorePercent')::integer,0),percentage),
      'attemptsCount',coalesce((module_progress->>'attemptsCount')::integer,0)+1,
      'completedDifficulties',completed_difficulties,
      'lastAttemptDate',to_char(game.finished_at at time zone 'Asia/Manila','YYYY-MM-DD'),
      'quizHistory',jsonb_build_array(attempt)||coalesce(module_progress->'quizHistory','[]'::jsonb)
    );
    update public.student_progress p
    set xp=coalesce(p.xp,0)+reward.points,
        badges=coalesce(p.badges,'[]'::jsonb)||reward.badges,
        completed_quests=case when passed and not coalesce(p.completed_quests ? game.module_id,false)
          then coalesce(p.completed_quests,'[]'::jsonb)||jsonb_build_array(game.module_id)
          else coalesce(p.completed_quests,'[]'::jsonb) end,
        progress_by_module=jsonb_set(coalesce(p.progress_by_module,'{}'::jsonb),array[game.module_id],module_progress,true),
        updated_at=now()
    where p.user_id=p_student
    returning p.* into progress;

    insert into lq_private.quiz_rewards(session_id,points,badges,bridge_restored)
    values (p_session,reward.points,reward.badges,reward.bridge_restored);
  end if;

  return jsonb_build_object(
    'moduleId',game.module_id,'moduleProgress',progress.progress_by_module->game.module_id,
    'xp',progress.xp,'badges',progress.badges,'completedModules',progress.completed_quests,
    'totalPointsAwarded',reward.points,'newlyUnlockedBadges',reward.badges,
    'bridgeNewlyRestored',reward.bridge_restored
  );
end $$;
revoke all on function lq_private.settle_quiz_reward(uuid,uuid) from public, anon, authenticated;

create function public.settle_student_quiz_rewards(p_session uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'Approved student access required' using errcode='42501'; end if;
  return lq_private.settle_quiz_reward(auth.uid(),p_session);
end $$;
revoke all on function public.settle_student_quiz_rewards(uuid) from public, anon, authenticated;
grant execute on function public.settle_student_quiz_rewards(uuid) to authenticated;
