import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { asUser, database, uid } from './harness';

test('writes verified quiz XP once, preserves history and settles after Quest Coin eligibility', async t => {
  const db = await database();
  t.after(() => db.close());
  await db.exec(`
    alter table public.student_progress add column updated_at timestamptz;
    alter table public.quest_sessions add column question_ids text[], add column question_deadline timestamptz;
    alter table public.quest_answers add column correct boolean;
  `);
  const install = async (file: string) => db.exec(await readFile(new URL('../../supabase/changes/' + file, import.meta.url), 'utf8'));
  await db.query("insert into public.quest_sessions (id,user_id,module_id,finished_at) values ($1,$2,'g7-q1-m1',now()-interval '1 day')", [uid(500),uid(1)]);
  await install('server_quiz_rewards.sql');
  const settle = (viewer: number, session: number) => asUser(db,uid(viewer),async () => {
    const response = await db.query<{
      data: { xp: number; totalPointsAwarded: number; newlyUnlockedBadges: string[]; bridgeNewlyRestored: boolean;
        moduleProgress: { attemptsCount: number; quizHistory: Array<{ subject?: string; moduleTitle: string }> } };
    }>('select public.settle_student_quiz_rewards($1) as data',[uid(session)]);
    return response.rows[0].data;
  });
  const recordAnswers = async (session: number, score: number, grade = 'easy') => {
    await db.query(`
      insert into public.quest_sessions(id,user_id,module_id,game_mode,difficulty,question_ids,next_index,score,question_deadline)
      values ($1,$2,'g7-q1-m1','analogyMaster',$3,array['a','b','c','d','e'],5,$4,now()+interval '60 seconds')
    `, [uid(session), uid(1), grade, score]);
    for (let index = 0; index < 5; index++) {
      await db.query('insert into public.quest_answers(session_id,question_index,submitted_answer,correct) values ($1,$2,$3,$4)',
        [uid(session),index,'sample answer',index<score]);
    }
  };
  await assert.rejects(settle(1, 500), /Finished quiz session is unavailable/);
  await recordAnswers(501,4);
  await assert.rejects(settle(1, 501), /Finished quiz session is unavailable/);
  await db.query('update public.quest_sessions set finished_at=now() where id=$1', [uid(501)]);
  await assert.rejects(settle(2, 501), /Finished quiz session is unavailable/);
  const first = await settle(1,501);
  assert.equal(first.totalPointsAwarded,840);
  assert.equal(first.xp,100839);
  assert.deepEqual(first.newlyUnlockedBadges,['first_quiz_pass','bridge_builder_1']);
  assert.equal(first.bridgeNewlyRestored,true);
  assert.equal(first.moduleProgress.quizHistory[0].moduleTitle,'Analogy');
  assert.deepEqual(await settle(1,501),first);

  await install('enforce_server_progress_writes.sql');
  await assert.rejects(asUser(db,uid(1),()=>db.query('update public.student_progress set xp=xp+1 where user_id=$1', [uid(1)])), /permission denied/);
  assert.deepEqual(await settle(1,501),first);

  await recordAnswers(502,3,'moderate');
  await db.exec('begin');
  try {
    await db.query('update public.quest_sessions set finished_at=now() where id=$1', [uid(502)]);
    const pending = await db.query<{ count:number }>('select count(*)::int as count from lq_private.quiz_rewards where session_id=$1', [uid(502)]);
    assert.equal(pending.rows[0].count,0);
    await db.exec('commit');
  } catch (error) {
    await db.exec('rollback');
    throw error;
  }
  const second = await settle(1,502);
  assert.equal(second.totalPointsAwarded,525);
  assert.equal(second.xp,first.xp+525);
  assert.equal(second.bridgeNewlyRestored,false);
  assert.deepEqual(second.newlyUnlockedBadges,[]);
  assert.equal(second.moduleProgress.attemptsCount,2);
  assert.equal(second.moduleProgress.quizHistory.length,2);
  assert.equal((await db.query<{ kept: boolean }>(
    "select badges ? 'private-badge' and progress_by_module ? 'one' as kept from public.student_progress where user_id=$1",[uid(1)],
  )).rows[0].kept,true);
});
