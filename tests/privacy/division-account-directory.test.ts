import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { asUser, database, uid } from './harness';

test('directory is minimal, dismissal is school-scoped, and deletion preserves linked records', async t => {
  const db = await database();
  t.after(() => db.close());
  await db.exec(`
    alter table profiles add column school text, add column learner_id text, add column updated_at timestamptz;
    alter table quest_sessions add column question_ids text[];
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb, email_confirmed_at timestamptz, created_at timestamptz default now());
    create table auth.sessions (user_id uuid);
    create schema storage;
    create table storage.objects (owner_id text);
    insert into auth.users(id) select id from profiles;
    alter table profiles add foreign key(id) references auth.users(id) on delete cascade;
    create table lq_private.guide_rollout (activated_at timestamptz);
    create table lq_private.guide_receipts (user_id uuid primary key);
    create function lq_private.allocate_class_code() returns text language sql as
     $$select 'LQ-'||upper(left(replace(gen_random_uuid()::text,'-',''),8))$$;
  `);
  const apply = async (name: string) => db.exec(await readFile(new URL('../../'+name, import.meta.url), 'utf8'));
  await apply('supabase/changes/account_approval_queues.sql');
  await apply('scripts/sql/monthly-reports.sql');
  await apply('supabase/changes/school_governance.sql');
  await apply('supabase/changes/principal_only_teacher_reviews.sql');
  await apply('supabase/changes/division_account_directory.sql');
  const school = 'Alegria Integrated School';
  const otherSchool = 'Badas National High School';
  await db.query('update lq_private.schools set approved=true where name=$1', [school]);
  await db.query('insert into lq_private.division_admins values ($1)', [uid(9)]);
  await db.query('insert into lq_private.school_principals select $1,id from lq_private.schools where name=$2', [uid(10),school]);
  await db.query("update profiles set school_name=$2,status='rejected' where id=any($1::uuid[])", [[uid(7),uid(11)],school]);
  await db.query("update profiles set school_name=$2,status='rejected' where id=$1", [uid(8),otherSchool]);
  await db.query("insert into lq_private.notice_acknowledgements(user_id,notice_version) values($1,'test')", [uid(11)]);

  async function call(user: number, name: string, params: unknown[] = []) {
    return asUser(db, uid(user), async () => (await db.query<{ data: any }>(
      `select public.${name}(${params.map((_,index)=>'$'+(index+1)).join(',')}) as data`,params)).rows[0].data);
  }
  const directory = await call(9,'division_account_directory',['alegria','teacher','rejected',0]);
  assert.deepEqual(directory.accounts.map((account: any) => account.id).sort(), [uid(7),uid(11)]);
  assert.deepEqual(Object.keys(directory.accounts[0]).sort(), ['can_manage_access','id','name','role','school','status']);
  const students = (await call(9,'division_account_directory',[null,'student',null,0])).accounts;
  assert.ok(students.length > 0);
  assert.ok(students.every((account: any) => !account.can_manage_access));
  await assert.rejects(call(10,'division_account_directory'), /Division access required/);
  await assert.rejects(call(1,'division_account_directory'), /Division access required/);
  await assert.rejects(asUser(db,null,()=>db.query('select public.division_account_directory()'),'anon'), /permission denied/);

  const pending = await call(10,'principal_rejected_teacher_queue');
  assert.deepEqual(pending.map((account: any) => account.id).sort(), [uid(7),uid(11)]);
  await assert.rejects(call(10,'principal_dismiss_rejected_teacher',[uid(8)]), /unavailable/);
  await call(10,'principal_dismiss_rejected_teacher',[uid(7)]);
  await call(10,'principal_dismiss_rejected_teacher',[uid(7)]);
  assert.deepEqual((await call(10,'principal_rejected_teacher_queue')).map((account: any)=>account.id), [uid(11)]);
  assert.equal((await db.query<{ status: string }>("select status from profiles where id=$1", [uid(7)])).rows[0].status,'rejected');
  await assert.rejects(call(10,'division_delete_rejected_teacher',[uid(7),'Test principal']),/Division access required/);
  await assert.rejects(call(9,'division_delete_rejected_teacher',[uid(11),'Test retention']),/retention review/);
  await call(9,'division_delete_rejected_teacher',[uid(7),'Test deletion']);
  assert.equal((await db.query('select id from auth.users where id=$1', [uid(7)])).rows.length,0);
  assert.equal((await db.query("select id from profiles where id=$1", [uid(7)])).rows.length,0);
  assert.deepEqual((await db.query<{ action: string }>('select action from lq_private.school_governance_audit where subject_id=$1 order by id',[uid(7)])).rows.map(row=>row.action),
    ['rejected_teacher_dismissed','rejected_teacher_deleted']);
});
