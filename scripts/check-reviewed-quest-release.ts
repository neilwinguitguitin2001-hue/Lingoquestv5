import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const input = process.argv[2];
if (!input) throw new Error('Pass the directory from export-reviewed-quest-bank.ts');
const db = new PGlite();
const sql = (file: string) => fs.readFileSync(file, 'utf8');
const student = '6cb40b40-ad87-4afc-8d9c-5a9c0446941d';
const other = '8a953843-1fa1-4aab-bd51-982516be2885';
const moduleId = 'g8-q2-m1';
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql as 'select null::uuid';
    create schema lq_private;
    create table public.profiles(id uuid primary key, role text, status text);
    create table public.student_progress(user_id uuid primary key, badges jsonb default '{}',
      progress_by_module jsonb default '{}', completed_quests jsonb default '[]');
    create function public.privacy_record_completion(uuid,text) returns void language plpgsql as 'begin end;';
    insert into auth.users values ('${student}'),('${other}');
    insert into profiles values ('${student}','student','approved'),('${other}','student','approved');
    insert into student_progress(user_id,progress_by_module) values
      ('${student}','{"${moduleId}":{"lessonCompleted":true}}');
  `);
  for (const migration of ['quest_economy','quest_rpc','quest_market','quest_market_badge_eligibility']) {
    await db.exec(sql(`supabase/migrations/20261105_${migration}.sql`));
  }
  await db.exec(sql('supabase/changes/lesson_before_quiz.sql'));
  await db.exec(sql('supabase/changes/stage_reviewed_quest_bank.sql'));
  const manifest = JSON.parse(sql(path.join(input, 'manifest.json')));
  for (const batch of manifest.batches) await db.exec(sql(path.join(input, batch)));
  await db.exec(sql('supabase/changes/publish_reviewed_quest_bank.sql'));

  const query = async <T>(statement: string, parameters: unknown[] = []) =>
    (await db.query<{data:T}>(statement, parameters)).rows[0]?.data;
  const start = "select public.quest_start_reviewed($1,$2,$3,'easy') as data";
  await assert.rejects(query(start,[other,moduleId,'pictureHunt']),/finish the lesson/i);
  for (const [mode,total] of [['pictureHunt',5],['all',10]] as const) {
    const result = await query<{sessionId:string; total:number; question:{id:string;source?:object;sourceGraphic?:{evidenceLabels?:unknown}; answer:string}}>(start,[student,moduleId,mode]);
    assert.equal(result.total,total);
    assert.match(result.question.id,/-revised-/);
    assert.equal(result.question.source,undefined);
    assert.equal(result.question.sourceGraphic?.evidenceLabels,undefined);
    assert.doesNotMatch(result.question.answer,/[A-Za-z0-9]/);
    assert.match(result.sessionId,/^[\da-f-]+$/);
    const current = 'select public.quest_current_question($1,$2) as data';
    const submit = 'select public.quest_submit($1,$2,$3) as data';
    await assert.rejects(query(current,[other,result.sessionId]),/session unavailable/i);
    for (let i=0; i<total; i++) {
      const next = await query<{index:number;total:number;question:{id:string}}>(current,[student,result.sessionId]);
      assert.equal(next.index,i);
      assert.equal(next.total,total);
      const key = await query<string>("select payload->>'answer' as data from quest_question_bank where id=$1",[next.question.id]);
      const grade = await query<{correct:boolean}>(submit,[student,result.sessionId,i===0 ? '' : key]);
      assert.equal(grade.correct,i>0);
    }
    const finish = 'select public.quest_finish($1,$2) as data';
    const end = await query<{total:number;score:number;balance:number}>(finish,[student,result.sessionId]);
    assert.equal(end.total,total);
    assert.equal(end.score,total-1);
    assert.deepEqual(await query(finish,[student,result.sessionId]),end);
    if (total===5) {
      const bonus = await query<number>("select count(*)::int as data from quest_ledger where event_key like 'game:%' or event_key like 'perfect:%'");
      assert.equal(bonus,0);
    }
  }
  assert.equal(await query<number>('select count(*)::int as data from quest_question_bank'),manifest.bankCount);
  assert.equal(await query<boolean>("select has_function_privilege('authenticated','public.quest_start_reviewed(uuid,text,text,text)','execute') as data"), false);
  console.log('Verified the full bank import and server-side round selection, lesson gating, answer masking, ownership, scoring and idempotent finish for 5- and 10-question rounds.');
} finally {
  await db.close();
}
