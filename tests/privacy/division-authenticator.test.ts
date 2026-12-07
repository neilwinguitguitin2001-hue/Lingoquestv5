import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';

test('division permissions require a second factor after TOTP enrollment is verified', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const divide = '00000000-0000-4000-8000-000000000001';
  const outsider = '00000000-0000-4000-8000-000000000002';
  await db.exec(`
    create schema auth;
    create schema lq_private;
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable
      as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
    create table public.profiles(id uuid primary key, role text, status text);
    create table lq_private.division_admins(account_id uuid primary key);
    create table auth.mfa_factors(user_id uuid, factor_type text, status text);
  `);
  await db.exec(await readFile(new URL('../../supabase/migrations/20261203163000_division_authenticator.sql', import.meta.url), 'utf8'));
  await db.query("insert into public.profiles values ($1, 'admin', 'approved'), ($2, 'admin', 'approved')", [divide, outsider]);
  await db.query('insert into lq_private.division_admins values ($1)', [divide]);

  async function authorized(sessionUser: string, assurance?: 'aal1' | 'aal2', target = divide) {
    await db.query("select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claims', $2, false)",
      [sessionUser, JSON.stringify(assurance ? { aal: assurance } : {})]);
    const result = await db.query<{ authorized: boolean }>('select lq_private.is_division_admin($1) as authorized', [target]);
    return result.rows[0].authorized;
  }

  assert.equal(await authorized(divide, 'aal1'), true);
  await db.query("insert into auth.mfa_factors values ($1, 'totp', 'unverified')", [divide]);
  assert.equal(await authorized(divide, 'aal1'), true);
  await db.query("update auth.mfa_factors set status = 'verified' where user_id = $1", [divide]);
  assert.equal(await authorized(divide), false);
  assert.equal(await authorized(divide, 'aal1'), false);
  assert.equal(await authorized(divide, 'aal2'), true);
  assert.equal(await authorized(outsider, 'aal2'), false);
  assert.equal(await authorized(outsider, 'aal2', outsider), false);
  await db.query("update public.profiles set status = 'suspended' where id = $1", [divide]);
  assert.equal(await authorized(divide, 'aal2'), false);
});
