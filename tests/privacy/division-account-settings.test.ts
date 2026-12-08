import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { asUser, uid } from './harness';
import { studentLifecycleFixtures } from './student-lifecycle-fixtures';

test('division account settings are self-scoped and reflect confirmed email changes', async t => {
  const { db } = await studentLifecycleFixtures();
  t.after(() => db.close());
  await db.exec(`
    create table auth.mfa_factors(id uuid, user_id uuid, factor_type text, status text, friendly_name text, created_at timestamptz default now());
    create function auth.jwt() returns jsonb language sql as
      $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
    insert into auth.users(id,email,email_confirmed_at)
      select id,coalesce(email,username||'@example.test','principal@example.test'),now() from profiles;
  `);
  for (const file of ['supabase/changes/principal_account_settings.sql', 'supabase/migrations/20261203163000_division_authenticator.sql', 'supabase/changes/division_account_settings.sql']) {
    await db.exec(await readFile(new URL('../../' + file, import.meta.url), 'utf8'));
  }
  const settings = (actor: number) => asUser(db, uid(actor), async () => {
    const result = await db.query<{ data: { display_name: string; email: string; pending_email: string; authenticators: {id: string}[] } }>(
      'select public.staff_account_settings() as data',
    );
    return result.rows[0].data;
  });
  const principal = await settings(20);
  await assert.rejects(settings(1), /Staff account access required/);
  const before = await settings(9);
  await asUser(db, uid(9), () => db.query("select public.staff_update_profile('Division sample revised',null,null)"));
  assert.equal((await settings(9)).display_name, 'Division sample revised');
  assert.equal((await settings(20)).display_name, principal.display_name);
  await db.query("update auth.users set email_change='new@example.test' where id=$1", [uid(9)]);
  assert.equal((await settings(9)).pending_email, 'new@example.test');
  assert.equal((await settings(9)).email, before.email);
  await db.query("update auth.users set email='new@example.test',email_change='' where id=$1", [uid(9)]);
  const profile = await db.query<{email: string; role: string}>('select email,role from public.profiles where id=$1', [uid(9)]);
  assert.deepEqual(profile.rows[0], { email: 'new@example.test', role: 'admin' });
  await db.query("insert into auth.mfa_factors(id,user_id,factor_type,status) values($1,$2,'totp','verified')", [uid(99), uid(9)]);
  await assert.rejects(settings(9), /Staff account access required/);
  await db.query("select set_config('request.jwt.claims','{\"aal\":\"aal2\"}',false)");
  assert.equal((await settings(9)).authenticators[0].id, uid(99));
  assert.deepEqual((await settings(20)).authenticators, []);
});
