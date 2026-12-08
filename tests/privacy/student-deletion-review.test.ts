import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { uid } from './harness';
import { studentLifecycleFixtures } from './student-lifecycle-fixtures';

test('student deletion requires a scoped request, authorized approval, and a retention check', async t => {
  const { db, call } = await studentLifecycleFixtures();
  t.after(() => db.close());
  await db.exec(`
    create schema storage;
    create table storage.objects(owner_id text);
    create table lq_private.support_feedback(author_id uuid);
    insert into auth.users(id,email) select id,email from profiles;
    alter table profiles add foreign key (id) references auth.users(id) on delete cascade;
    alter table student_progress add foreign key (user_id) references auth.users(id) on delete cascade;
    alter table quiz_results add foreign key (user_id) references auth.users(id) on delete cascade;
  `);
  await db.exec(await readFile(new URL('../../supabase/changes/student_deletion_review.sql', import.meta.url), 'utf8'));
  const learner = uid(1);
  type Queue = { canReview: boolean; canExecute: boolean; requests: { id: string; state: string; name: string; reason: string | null }[] };
  const request = (actor: number, reason: string) => call(actor, 'submit_student_deletion_request', [learner, reason]);
  const queue = () => call<Queue>(9, 'division_student_deletion_requests');
  const decision = (actor: number, id: string, action: string, note: string | null = null, confirmation: string | null = null) =>
    call(actor, 'division_decide_student_deletion', [id, action, note, confirmation]);

  await assert.rejects(request(20, '   '), /5 to 500 characters/);
  await assert.rejects(request(21, 'Wrong school test'), /Learner is unavailable/);
  await assert.rejects(request(7, 'Teacher access test'), /Learner is unavailable/);
  await request(20, 'Confirmed duplicate sample account');
  let item = (await queue()).requests[0];
  assert.equal(item.reason, 'Confirmed duplicate sample account');
  await assert.rejects(decision(9, item.id, 'execute', null, 'Sample Learner'), /unavailable for that action/);
  await assert.rejects(decision(20, item.id, 'approve', 'Unauthorized approval'), /Division access required/);
  await decision(9, item.id, 'dismiss', 'Duplicate report withdrawn');
  assert.equal((await queue()).requests[0].state, 'declined');
  assert.equal((await db.query('select id from profiles where id=$1', [learner])).rows.length, 1);

  await request(20, 'Confirmed duplicate sample account');
  item = (await queue()).requests[0];
  await decision(9, item.id, 'approve', 'Case SAMPLE-01 approved for an empty-account removal');
  await assert.rejects(request(20, 'Attempt to change the approved reason'), /active request already exists/);
  await assert.rejects(decision(9, item.id, 'execute', null, 'Different name'), /exact name/);
  await assert.rejects(decision(9, item.id, 'execute', null, 'Sample Learner'), /linked records/);
  assert.equal((await db.query('select user_id from student_progress where user_id=$1', [learner])).rows.length, 1);

  // Simulate a separate empty-account fixture after the retention check.
  await db.query('delete from student_progress where user_id=$1', [learner]);
  await db.query('delete from quiz_results where user_id=$1', [learner]);
  await db.query('update lq_private.student_deletion_permissions set can_execute=false where account_id=$1', [uid(9)]);
  await assert.rejects(decision(9, item.id, 'execute', null, 'Sample Learner'), /not authorized/);
  await db.query('update lq_private.student_deletion_permissions set can_execute=true where account_id=$1', [uid(9)]);
  await decision(9, item.id, 'execute', null, 'Sample Learner');
  assert.equal((await db.query('select id from auth.users where id=$1', [learner])).rows.length, 0);
  assert.equal((await db.query('select id from profiles where id=$1', [learner])).rows.length, 0);
  assert.deepEqual((await queue()).requests.find(entry => entry.id === item.id)?.state, 'completed');
  assert.equal((await queue()).requests.find(entry => entry.id === item.id)?.reason, null);
  await assert.rejects(decision(9, item.id, 'execute', null, 'Sample Learner'), /unavailable for that action/);
});
