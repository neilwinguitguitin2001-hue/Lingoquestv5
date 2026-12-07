import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { asUser, database, uid } from './harness';

test('learner reports use finished quest sessions and preserve privacy and audit logging', async () => {
  const db = await database();
  try {
    await db.exec('alter table public.quest_sessions add column question_ids text[]');
    await db.exec(await readFile(new URL('../../supabase/changes/verified_learner_reports_and_rls.sql', import.meta.url), 'utf8'));
    await db.query('insert into lq_private.teacher_assignments values ($1,$2)', [uid(1), uid(7)]);
    await db.query(`
      insert into public.quest_sessions (id, user_id, module_id, score, question_ids, finished_at)
      values ($1,$2,'analogy',4,array['a','b','c','d','e'],'2026-11-20 12:00+00'),
             ($3,$2,'other-module',0,array['a'],null),
             ($4,$5,'peer-module',1,array['a'],now())
    `, [uid(501), uid(1), uid(502), uid(503), uid(2)]);

    const report = (viewer: number) => asUser(db, uid(viewer), async () => {
      const result = await db.query<{ data: { quiz_results: unknown[] } }>(
        'select public.privacy_individual_report($1) as data', [uid(1)],
      );
      return result.rows[0].data;
    });

    const own = await report(1);
    assert.deepEqual(own.quiz_results, [{
      id: uid(501), quest_id: 'analogy', score: 4, total: 5, percentage: 80,
      created_at: '2026-11-20T12:00:00+00:00',
    }]);
    assert.deepEqual((await report(7)).quiz_results, own.quiz_results);
    await assert.rejects(report(8), /Record is not available/);
    await assert.rejects(report(9), /Record is not available/);
    assert.equal((await db.query<{ count: number }>(
      'select count(*)::int as count from lq_private.performance_access_log where student_id=$1', [uid(1)],
    )).rows[0].count, 2);
  } finally {
    await db.close();
  }
});
