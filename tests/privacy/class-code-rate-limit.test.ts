import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { asUser, database, uid } from './harness';

test('public registration checks approved class codes through a private rate limit', async t => {
  const db = await database();
  t.after(() => db.close());

  const assignmentSql = await readFile(new URL('../../supabase/changes/teacher_class_assignments.sql', import.meta.url), 'utf8');
  const [, lookup] = assignmentSql.match(/(create or replace function public\.class_code_enrollment\(p_code text\)[\s\S]*?\$\$;)/) ?? [];
  assert.ok(lookup);
  await db.exec(`
    create table lq_private.teacher_class_setup (teacher_id uuid);
    create table lq_private.teacher_classes (teacher_id uuid, grade integer, section text);
    ${lookup}
    grant execute on function public.class_code_enrollment(text) to anon, authenticated;
  `);
  await db.query("update public.profiles set class_code='LQ-VALID07',school_name='Sample School' where id=$1", [uid(7)]);
  await db.query("update public.profiles set class_code='LQ-PAUSED8',status='suspended' where id=$1", [uid(8)]);
  await db.query('insert into lq_private.teacher_class_setup values ($1)', [uid(7)]);
  await db.query("insert into lq_private.teacher_classes values ($1,7,'Orchid')", [uid(7)]);
  for (const name of ['rate_limit_class_code_lookup', 'retire_direct_class_code_lookup']) {
    await db.exec(await readFile(new URL('../../supabase/changes/' + name + '.sql', import.meta.url), 'utf8'));
  }
  const caller = 'a'.repeat(64);
  const check = (code: string, key = caller) => asUser(db, null, async () => {
    const result = await db.query<{ outcome: {choices?: unknown; retryAfter?: number} }>(
      'select public.check_class_code($1,$2) as outcome', [code, key],
    );
    return result.rows[0].outcome;
  }, 'service_role');

  const choices = { school: 'Sample School', configured: true, classes: [{grade: 7, section: 'Orchid'}] };
  assert.deepEqual(await check(' lq-valid07 '), { choices });
  assert.deepEqual(await check('LQ-PAUSED8'), { choices: null });
  for (let i = 1; i < 20; i++) {
    assert.deepEqual(await check('LQ-MISTYPE'), { choices: null });
  }
  const limited = await check('LQ-VALID07');
  assert.ok(Number(limited.retryAfter) > 0 && Number(limited.retryAfter) <= 300);
  assert.deepEqual(await check('LQ-VALID07', 'b'.repeat(64)), { choices });
  await db.query("update lq_private.class_code_lookup_limits set expires_at=now()-interval '1 second' where caller_key=$1", [caller]);
  assert.deepEqual(await check('LQ-VALID07'), { choices });

  for (const role of ['anon', 'authenticated']) {
    assert.equal((await db.query<{ direct: boolean; limited: boolean }>(
      "select has_function_privilege($1,'public.class_code_enrollment(text)','EXECUTE') direct, has_function_privilege($1,'public.check_class_code(text,text)','EXECUTE') limited",
      [role],
    )).rows[0].direct, false);
    await assert.rejects(asUser(db, null, () => db.query('select public.check_class_code($1,$2)', ['LQ-VALID07', caller]), role), /permission denied/);
  }
});
