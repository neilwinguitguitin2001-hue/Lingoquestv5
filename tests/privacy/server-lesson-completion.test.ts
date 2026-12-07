import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { asUser, database, uid } from './harness';

test('lesson completion is scoped to the signed-in learner and awards XP once', async () => {
  const db = await database();
  try {
    await db.exec(`
      alter table public.student_progress add column updated_at timestamptz;
      create table public.quest_question_bank (module_id text);
      insert into public.quest_question_bank values ('analogy'), ('one');
      update public.student_progress set progress_by_module='{"one":{"lessonCompleted":true,"bestScorePercent":73}}'
      where user_id='00000000-0000-4000-8000-000000000001';
      insert into public.quest_sessions(user_id,module_id,finished_at) values
        ('00000000-0000-4000-8000-000000000002','analogy',now());
    `);
    const migration = await readFile(new URL('../../supabase/changes/server_lesson_completion.sql', import.meta.url), 'utf8');
    await db.exec(migration);
    await db.exec(migration);
    await db.exec(await readFile(new URL('../../supabase/changes/lesson_before_quiz.sql', import.meta.url), 'utf8'));
    await db.exec(await readFile(new URL('../../supabase/changes/require_server_lesson_receipts.sql', import.meta.url), 'utf8'));
    const start = (viewer: number, moduleId: string) => db.query(
      'insert into public.quest_sessions(user_id,module_id) values($1,$2)', [uid(viewer), moduleId],
    );
    await start(1, 'one');
    await assert.rejects(start(1, 'analogy'), /Finish the lesson/);
    const complete = (viewer: number, module: string) => asUser(db, uid(viewer), async () => {
      const result = await db.query<{ data: { xp: number; badges: string[]; moduleProgress: { lessonCompleted: boolean; bestScorePercent: number } } }>(
        'select public.complete_student_lesson($1) as data', [module],
      );
      return result.rows[0].data;
    });

    const legacy = await complete(1, 'one');
    assert.equal(legacy.xp, 99999);
    assert.equal(legacy.moduleProgress.bestScorePercent, 73);
    assert.equal((await complete(2, 'analogy')).xp, 99999);

    const first = await complete(1, 'analogy');
    assert.equal(first.xp, 100049);
    assert.equal(first.moduleProgress.lessonCompleted, true);
    assert.ok(first.badges.includes('first_lesson'));
    assert.deepEqual(await complete(1, 'analogy'), first);
    await start(1, 'analogy');
    await assert.rejects(complete(1, 'missing'), /Lesson is unavailable/);
    await assert.rejects(complete(7, 'analogy'), /Approved student access required/);
    await assert.rejects(asUser(db, uid(2), () => db.query('select * from lq_private.lesson_completions')));
    await db.query("update profiles set status='suspended' where id=$1", [uid(2)]);
    await assert.rejects(complete(2, 'one'), /Approved student access required/);
    const receipts = await db.query<{ count: number }>(
      "select count(*)::int as count from lq_private.lesson_completions where not legacy and module_id='analogy'",
    );
    assert.equal(receipts.rows[0].count, 1);
  } finally {
    await db.close();
  }
});
