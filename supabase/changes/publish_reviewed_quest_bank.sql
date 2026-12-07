begin;

-- Validate the complete staging set before changing any active quiz behavior.
do $$
begin
 if (select count(*) from lq_private.quest_reviewed_import) <> 106
    or (select count(*) from lq_private.quest_reviewed_import m cross join lateral jsonb_array_elements(m.bank) q) <> 18226
    or (select count(*) from lq_private.quest_reviewed_import m cross join lateral jsonb_array_elements(m.rounds) r) <> 6360 then
  raise exception 'Review bank upload is incomplete';
 end if;
 if exists (
  select 1 from lq_private.quest_reviewed_import m
  cross join (values ('easy'),('moderate'),('hard')) level(value)
  cross join (values ('analogyMaster'),('missingPiece'),('crosswordGame'),('pictureHunt'),('typeHunter')) mode(value)
  where (select count(distinct q->>'id') from jsonb_array_elements(m.bank) q
         where q->>'difficulty'=level.value and q->>'type'=mode.value) < 5
 ) then raise exception 'A reviewed question pool is incomplete'; end if;
end;
$$;

create table if not exists lq_private.quest_reviewed_mixed_rounds (
 module_id text not null,
 difficulty text not null check (difficulty in ('easy','moderate','hard')),
 question_ids text[] not null check (cardinality(question_ids)=10),
 primary key (module_id,difficulty,question_ids)
);
alter table lq_private.quest_reviewed_mixed_rounds enable row level security;
revoke all on table lq_private.quest_reviewed_mixed_rounds from public,anon,authenticated,service_role;

insert into public.quest_question_bank(id,module_id,game_mode,difficulty,pdf_file_id,pdf_sha256,pdf_page,payload)
select q->>'id',m.module_id,q->>'type',q->>'difficulty',q#>>'{source,fileId}',q#>>'{source,pdfSha256}',(q#>>'{source,page}')::integer,q
from lq_private.quest_reviewed_import m cross join lateral jsonb_array_elements(m.bank) as q
on conflict (id) do nothing;

do $$
begin
 if exists (
  select 1 from lq_private.quest_reviewed_import m cross join lateral jsonb_array_elements(m.bank) q
  join public.quest_question_bank existing on existing.id=q->>'id'
  where existing.payload is distinct from q or existing.module_id is distinct from m.module_id
 ) then raise exception 'An existing question has a different published payload'; end if;
end;
$$;

insert into lq_private.quest_reviewed_mixed_rounds(module_id,difficulty,question_ids)
select m.module_id,r->>'difficulty',array(select jsonb_array_elements_text(r->'ids'))
from lq_private.quest_reviewed_import m cross join lateral jsonb_array_elements(m.rounds) as r
on conflict do nothing;

do $$
begin
 if exists (
   select 1
   from lq_private.quest_reviewed_mixed_rounds r
   cross join lateral (
    select count(*) as matched,count(distinct q.id) as questions,
      count(distinct q.payload->>'learningTargetId') as targets,
      count(distinct q.game_mode) as modes
    from unnest(r.question_ids) ids(id)
    join public.quest_question_bank q on q.id=ids.id and q.module_id=r.module_id and q.difficulty=r.difficulty
   ) check_round
   where check_round.matched<>10 or check_round.questions<>10 or check_round.targets<>10 or check_round.modes<>5
     or exists (select 1 from public.quest_question_bank q where q.id=any(r.question_ids)
                group by q.game_mode having count(*)<>2)
 ) then raise exception 'A mixed round has invalid questions'; end if;
end;
$$;

alter table public.quest_sessions drop constraint quest_sessions_question_ids_check;
alter table public.quest_sessions add constraint quest_sessions_question_ids_check
 check (cardinality(question_ids) in (5,10) and next_index<=cardinality(question_ids) and score<=next_index);

create or replace function lq_private.quest_answer_value(p_mode text,p_value text)
returns text language sql immutable strict set search_path = ''
as $$
  select case when p_mode='crosswordGame' then regexp_replace(translate(value, '''’', ''),'[[:space:]-]','','g')
              else regexp_replace(value,'[[:space:]]*/[[:space:]]*',' / ','g') end
  from (select lower(btrim(regexp_replace(translate(normalize(p_value,NFKC),'‐‑–—','----'),'[[:space:]]+',' ','g'))) value) normalized;
$$;
revoke all on function lq_private.quest_answer_value(text,text) from public,anon,authenticated;

CREATE OR REPLACE FUNCTION public.quest_start(p_user uuid, p_module text, p_mode text, p_difficulty text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_ids text[]:='{}'; v_picked text[]; v_session uuid; v_seconds integer; v_mode text; v_count integer;
begin
 if not exists(select 1 from profiles where id=p_user and role='student' and status='approved') then raise exception 'Approved student account required'; end if;
 if p_difficulty not in ('easy','moderate','hard') or p_mode not in ('all','analogyMaster','missingPiece','crosswordGame','pictureHunt','typeHunter') then raise exception 'Invalid game selection'; end if;
 for v_mode in select mode from unnest(case when p_mode='all' then array['analogyMaster','missingPiece','crosswordGame','pictureHunt','typeHunter'] else array[p_mode] end) mode order by random() loop
  v_count:=case when p_mode='all' then 2 else 10 end;
  with candidates as (
   select q.id,lower(regexp_replace(coalesce(nullif(q.payload->>'contextSentence',''),q.payload->>'prompt',q.id),'\s+',' ','g')) as clue,
    exists(select 1 from quest_sessions s where s.user_id=p_user and q.id=any(s.question_ids) and s.started_at>now()-interval '30 days') as seen,
    random() as tie
   from quest_question_bank q where q.module_id=p_module and q.difficulty=p_difficulty and q.game_mode=v_mode and q.id not like '%-revised-%'
    and not exists(select 1 from quest_question_bank used where used.id=any(v_ids) and coalesce(used.payload->>'assessmentKey',used.id)=coalesce(q.payload->>'assessmentKey',q.id))
  ), unique_clues as (
   select distinct on(clue) id,seen,tie from candidates order by clue,seen,tie
  ), selected as (select id from unique_clues order by seen,tie limit v_count)
  select array_agg(id order by random()) into v_picked from selected;
  if coalesce(array_length(v_picked,1),0)<>v_count then raise exception 'This module needs source review: 10 distinct verified questions are required for this game and difficulty'; end if;
  v_ids:=v_ids||v_picked;
 end loop;
 select array_agg(id order by random()) into v_ids from unnest(v_ids) id;
 if coalesce(array_length(v_ids,1),0)<>10 or (select count(distinct x) from unnest(v_ids) x)<>10 then raise exception 'This PDF game needs at least 10 verified questions'; end if;
 select coalesce((payload->>'timeLimitSeconds')::integer,60) into v_seconds from quest_question_bank where id=v_ids[1];
 insert into quest_sessions(user_id,module_id,game_mode,difficulty,question_ids,question_deadline) values(p_user,p_module,p_mode,p_difficulty,v_ids,now()+make_interval(secs=>v_seconds)) returning id into v_session;
 insert into quest_wallets(user_id) values(p_user) on conflict do nothing;
 return quest_current_question(p_user,v_session);
end $function$;

CREATE OR REPLACE FUNCTION public.quest_public_question(p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_payload jsonb; v_grid jsonb; v_options jsonb; v_pictures jsonb;
begin
  select payload into v_payload from quest_question_bank where id=p_id;
  if v_payload is null then raise exception 'Question unavailable'; end if;
  select coalesce(jsonb_agg(case when item->>'letter'=' ' then item else jsonb_set(jsonb_set(item,'{letter}','""'::jsonb),'{isGiven}','false'::jsonb) end order by ord),'[]'::jsonb)
    into v_grid from jsonb_array_elements(coalesce(v_payload->'crosswordClue'->'letterGrid','[]'::jsonb)) with ordinality as x(item,ord);
  select coalesce(jsonb_agg(value order by random()),'[]'::jsonb) into v_options
    from jsonb_array_elements(coalesce(v_payload->'options','[]'::jsonb));
  select coalesce(jsonb_agg(value order by random()),'[]'::jsonb) into v_pictures
    from jsonb_array_elements(coalesce(v_payload->'pictureOptions','[]'::jsonb));
  v_payload := v_payload - 'explanation' - 'hint' - 'source' - 'answer' - 'learningTargetId' - 'assessmentKey';
  if v_payload ? 'sourceGraphic' then
    v_payload := v_payload #- '{sourceGraphic,evidenceLabels}' #- '{sourceGraphic,quizVisual,focus}';
  end if;
  v_payload := v_payload || jsonb_build_object('answer',regexp_replace(coalesce((select payload->>'answer' from quest_question_bank where id=p_id),''),'[[:alnum:]]','•','g'));
  if v_payload ? 'options' then v_payload := jsonb_set(v_payload,'{options}',v_options); end if;
  if v_payload ? 'pictureOptions' then v_payload := jsonb_set(v_payload,'{pictureOptions}',v_pictures); end if;
  if v_payload ? 'crosswordClue' then v_payload := jsonb_set(v_payload,'{crosswordClue,letterGrid}',v_grid); end if;
  return v_payload;
end $function$;

CREATE OR REPLACE FUNCTION public.quest_current_question(p_user uuid, p_session uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_session quest_sessions%rowtype;
begin
  select * into v_session from quest_sessions where id=p_session and user_id=p_user;
  if not found or v_session.finished_at is not null then raise exception 'Session unavailable'; end if;
  if v_session.next_index >= cardinality(v_session.question_ids) then return jsonb_build_object('complete',true); end if;
  return jsonb_build_object('sessionId',p_session,'index',v_session.next_index,'total',cardinality(v_session.question_ids),'question',quest_public_question(v_session.question_ids[v_session.next_index+1]),'deadline',v_session.question_deadline);
end $function$;

CREATE OR REPLACE FUNCTION public.quest_submit(p_user uuid, p_session uuid, p_answer text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_session quest_sessions%rowtype; v_question jsonb; v_id text; v_correct boolean; v_expired boolean; v_answer text; v_seconds integer; v_balance integer;
begin
  select * into v_session from quest_sessions where id=p_session and user_id=p_user for update;
  if not found or v_session.finished_at is not null or v_session.next_index>=cardinality(v_session.question_ids) then raise exception 'Session unavailable'; end if;
  v_id:=v_session.question_ids[v_session.next_index+1];
  select payload into v_question from quest_question_bank where id=v_id;
  v_answer:=coalesce(v_question->>'answer','');
  v_expired:=now()>v_session.question_deadline;
  v_correct:=not v_expired and nullif(btrim(p_answer),'') is not null and
    lq_private.quest_answer_value(v_question->>'type',p_answer)=lq_private.quest_answer_value(v_question->>'type',v_answer);
  insert into quest_answers(session_id,question_index,question_id,submitted_answer,correct)
    values(p_session,v_session.next_index,v_id,left(p_answer,500),v_correct);
  if v_correct then v_balance:=quest_credit(p_user,'correct:'||v_id,5); end if;
  if v_session.next_index+1<cardinality(v_session.question_ids) then
    select coalesce((payload->>'timeLimitSeconds')::integer,60) into v_seconds from quest_question_bank where id=v_session.question_ids[v_session.next_index+2];
  end if;
  update quest_sessions set next_index=next_index+1,score=score+case when v_correct then 1 else 0 end,
    question_deadline=case when v_session.next_index+1<cardinality(v_session.question_ids) then now()+make_interval(secs=>v_seconds) else null end where id=p_session;
  return jsonb_build_object('correct',v_correct,'expired',v_expired,'answer',v_answer,'explanation',v_question->>'explanation','sourcePage',v_question->'source'->>'page','balance',v_balance);
end $function$;

CREATE OR REPLACE FUNCTION public.quest_finish(p_user uuid, p_session uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_session quest_sessions%rowtype; v_balance integer; v_total integer;
begin
  select * into v_session from quest_sessions where id=p_session and user_id=p_user for update;
  v_total:=cardinality(v_session.question_ids);
  if not found or v_session.next_index<>v_total then raise exception 'Answer every question before finishing'; end if;
  if v_session.finished_at is null then
    update quest_sessions set finished_at=now() where id=p_session;
    -- Completion and perfect bonuses retain their ten-question requirement.
    if v_total=10 then
     v_balance:=quest_credit(p_user,'game:'||v_session.module_id||':'||v_session.game_mode||':'||v_session.difficulty,15);
    if v_session.score=10 then v_balance:=quest_credit(p_user,'perfect:'||v_session.module_id||':'||v_session.game_mode||':'||v_session.difficulty,25); end if;
    end if;
    v_balance:=quest_credit(p_user,'daily:'||to_char(now() at time zone 'Asia/Manila','YYYY-MM-DD'),20);
    if v_session.score*100>=v_total*75 then
      v_balance:=quest_credit(p_user,'module:'||v_session.module_id,50);
      -- The existing UI unlocks these two badges on a first passing quiz.
      -- Their coins are awarded once, from a verified server-graded result.
      if not exists(select 1 from student_progress where user_id=p_user and badges ? 'first_quiz_pass') then
        v_balance:=quest_credit(p_user,'badge:first_quiz_pass',10);
      end if;
      if not exists(select 1 from student_progress where user_id=p_user and badges ? 'bridge_builder_1') then
        v_balance:=quest_credit(p_user,'badge:bridge_builder_1',10);
      end if;
    end if;
  end if;
  select balance into v_balance from quest_wallets where user_id=p_user;
  return jsonb_build_object('score',v_session.score,'total',v_total,'balance',v_balance);
end $function$;

CREATE OR REPLACE FUNCTION public.quest_activate(p_user uuid, p_session uuid, p_kind text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_session quest_sessions%rowtype; v_question jsonb; v_cost integer; v_balance integer; v_data jsonb:='{}'::jsonb; v_id text; v_answer text; v_hint_answer text; v_reminder text; v_reminder_page text; v_time integer;
begin
  v_cost:=case p_kind when 'smart_hint' then 30 when 'time_freeze' then 50 when 'fifty_fifty' then 60 when 'extra_time' then 40 when 'second_chance' then 80 when 'lesson_peek' then 20 else null end;
  if v_cost is null then raise exception 'Unknown power-up'; end if;
  select * into v_session from quest_sessions where id=p_session and user_id=p_user for update;
  if not found or v_session.finished_at is not null then raise exception 'Session unavailable'; end if;
  if exists(select 1 from quest_powerup_uses where session_id=p_session and kind=p_kind) then raise exception 'Power-up already used in this game'; end if;
  if p_kind='second_chance' then
    if v_session.next_index<1 or not exists(select 1 from quest_answers where session_id=p_session and question_index=v_session.next_index-1 and not correct) then raise exception 'No incorrect answer to retry'; end if;
    v_id:=v_session.question_ids[v_session.next_index];
  else
    if v_session.next_index>=cardinality(v_session.question_ids) then raise exception 'Game already answered'; end if;
    v_id:=v_session.question_ids[v_session.next_index+1];
  end if;
  select payload into v_question from quest_question_bank where id=v_id;
  v_answer:=v_question->>'answer';
  v_hint_answer:=v_answer;
  if v_question->>'type'='pictureHunt' then
    select option->>'label' into v_hint_answer from jsonb_array_elements(v_question->'pictureOptions') option where option->>'id'=v_answer;
  end if;
  if p_kind='fifty_fifty' and jsonb_array_length(coalesce(v_question->'options',v_question->'pictureOptions','[]'::jsonb))<4 then raise exception '50/50 needs four choices'; end if;
  update quest_inventory set quantity=quantity-1
    where user_id=p_user and kind=p_kind and quantity>0;
  if not found then raise exception 'No purchased power-up in inventory'; end if;
  insert into quest_powerup_uses(session_id,kind,question_index,cost)
    values(p_session,p_kind,case when p_kind='second_chance' then v_session.next_index-1 else v_session.next_index end,v_cost);
  select coalesce(balance,0) into v_balance from quest_wallets where user_id=p_user;
  if p_kind='smart_hint' then
    v_data:=jsonb_build_object('hint','The source expression begins with “'||left(coalesce(v_hint_answer,''),1)||'” and appears on PDF page '||(v_question->'source'->>'page')||'.');
  end if;
  if p_kind='lesson_peek' then
    select q.payload->'source'->>'quote',q.payload->'source'->>'page' into v_reminder,v_reminder_page
      from quest_question_bank q where q.module_id=v_session.module_id
      and q.payload->'source'->>'quote'<>v_question->'source'->>'quote'
      and position(lower(coalesce(v_hint_answer,'')) in lower(q.payload->'source'->>'quote'))=0
      order by random() limit 1;
    v_data:=jsonb_build_object('reminder',coalesce('PDF p. '||v_reminder_page||': '||v_reminder,v_question->>'contextSentence'));
  end if;
  if p_kind='fifty_fifty' then
    if v_question ? 'pictureOptions' then
      select jsonb_build_object('remove',coalesce(jsonb_agg(value->>'id'),'[]'::jsonb)) into v_data from (
        select value from jsonb_array_elements(v_question->'pictureOptions') value where value->>'id'<>v_answer order by random() limit 2
      ) x;
    else
      select jsonb_build_object('remove',coalesce(jsonb_agg(value),'[]'::jsonb)) into v_data from (
        select value from jsonb_array_elements(v_question->'options') value where value#>>'{}'<>v_answer order by random() limit 2
      ) x;
    end if;
  end if;
  if p_kind in ('time_freeze','extra_time') then
    v_time:=case when p_kind='time_freeze' then 10 else 15 end;
    update quest_sessions set question_deadline=question_deadline+make_interval(secs=>v_time) where id=p_session;
    v_data:=jsonb_build_object('seconds',v_time);
  end if;
  if p_kind='second_chance' then
    delete from quest_answers where session_id=p_session and question_index=v_session.next_index-1;
    update quest_sessions set next_index=next_index-1,question_deadline=now()+make_interval(secs=>coalesce((v_question->>'timeLimitSeconds')::integer,60)) where id=p_session;
    v_data:=jsonb_build_object('retry',true);
  end if;
  return v_data||jsonb_build_object('balance',v_balance);
end $function$;

create or replace function public.quest_start_reviewed(p_user uuid,p_module text,p_mode text,p_difficulty text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
 v_ids text[];
 v_session uuid;
 v_seconds integer;
 v_total integer;
begin
 if not exists(select 1 from public.profiles where id=p_user and role='student' and status='approved') then
  raise exception 'Approved student account required';
 end if;
 if p_difficulty is null or p_difficulty not in ('easy','moderate','hard') or p_mode is null
    or p_mode not in ('all','analogyMaster','missingPiece','crosswordGame','pictureHunt','typeHunter') then
  raise exception 'Invalid game selection';
 end if;

 v_total:=case when p_mode='all' then 10 else 5 end;
 if p_mode='all' then
  with recent as (
   select distinct unnest(s.question_ids) id from public.quest_sessions s
   where s.user_id=p_user and s.module_id=p_module and s.started_at>now()-interval '30 days'
  )
  select r.question_ids into v_ids from lq_private.quest_reviewed_mixed_rounds r
  where r.module_id=p_module and r.difficulty=p_difficulty
  order by (select count(*) from recent where id=any(r.question_ids)), random() limit 1;
 else
  with candidates as (
   select q.id, lower(regexp_replace(concat_ws(' ',q.payload->>'prompt',q.payload->>'contextSentence',q.payload#>>'{sourceGraphic,transcript}'),'[[:space:]]+',' ','g')) as clue,
    exists(select 1 from public.quest_sessions s where s.user_id=p_user and s.module_id=p_module
           and q.id=any(s.question_ids) and s.started_at>now()-interval '30 days') as seen,
    random() as tie
   from public.quest_question_bank q
   where q.module_id=p_module and q.difficulty=p_difficulty and q.game_mode=p_mode and q.id like '%-revised-%'
  ), unique_clues as (
   select distinct on (clue) id,seen,tie from candidates order by clue,seen,tie
  ), selected as (
   select id from unique_clues order by seen,tie limit v_total
  )
  select array_agg(id) into v_ids from selected;
 end if;
 if coalesce(cardinality(v_ids),0)<>v_total then raise exception 'This reviewed quiz round is unavailable'; end if;

 select array_agg(id order by random()) into v_ids from unnest(v_ids) id;
 select coalesce((payload->>'timeLimitSeconds')::integer,60) into v_seconds from public.quest_question_bank where id=v_ids[1];
 -- The existing lesson-completion trigger is checked for every inserted session.
 insert into public.quest_sessions(user_id,module_id,game_mode,difficulty,question_ids,question_deadline)
 values(p_user,p_module,p_mode,p_difficulty,v_ids,now()+make_interval(secs=>v_seconds)) returning id into v_session;
 insert into public.quest_wallets(user_id) values(p_user) on conflict do nothing;
 return public.quest_current_question(p_user,v_session);
end;
$$;
revoke all on function public.quest_start_reviewed(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.quest_start_reviewed(uuid,text,text,text) to service_role;

create or replace function lq_private.record_finished_activity()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
 if new.finished_at is not null and old.finished_at is null and new.next_index=cardinality(new.question_ids) then
  perform public.privacy_record_completion(new.user_id,'game:'||new.module_id||':'||new.game_mode);
 end if;
 return new;
end;
$$;

commit;
