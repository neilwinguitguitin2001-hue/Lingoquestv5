import { readFile } from 'node:fs/promises';
import { asUser, database, uid } from './harness';

export const schoolA = 'Alegria Integrated School';
export const schoolB = 'Mati National Comprehensive High School';

export async function studentLifecycleFixtures() {
  const db = await database();
  const install = async (file: string) => db.exec(await readFile(new URL('../../' + file, import.meta.url), 'utf8'));
  await db.exec(`
    alter table profiles add column school text, add column learner_id text, add column updated_at timestamptz;
    alter table quest_sessions add column question_ids text[];
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb, email_confirmed_at timestamptz, email_change text, created_at timestamptz default now());
    create table lq_private.guide_rollout (activated_at timestamptz);
    create table lq_private.guide_receipts (user_id uuid primary key);
    create function lq_private.allocate_class_code() returns text language sql as
      $$select 'LQ-'||upper(left(replace(gen_random_uuid()::text,'-',''),8))$$;
    update profiles set profile_data='{"isMainAdmin":true,"adminLevel":"main"}' where id='${uid(9)}';
  `);
  await install('supabase/changes/account_approval_queues.sql');
  await install('scripts/sql/monthly-reports.sql');
  await install('supabase/changes/school_governance.sql');
  await install('supabase/changes/teacher_class_assignments.sql');
  await db.query('update lq_private.schools set approved=true where name in ($1,$2)', [schoolA, schoolB]);
  await db.query(`
    insert into profiles(id,role,status,display_name,school_name) values
      ($1,'admin','approved','Preview Principal A',$3),($2,'admin','approved','Preview Principal B',$4)
  `, [uid(20), uid(21), schoolA, schoolB]);
  await db.query(`insert into lq_private.school_principals
    select case when name=$1 then $3::uuid else $4::uuid end,id from lq_private.schools where name in ($1,$2)
  `, [schoolA, schoolB, uid(20), uid(21)]);
  await db.query("update profiles set school_name=case when id=$1 then $3 else $4 end, class_code='LQ-'||right(id::text,8) where id in ($1,$2)", [uid(7), uid(8), schoolA, schoolB]);
  await db.query("update profiles set display_name='Sample Learner',school_name=$2,school=$2,teacher_id=$3::text,section='Mabini' where id=$1", [uid(1), schoolA, uid(7)]);
  await db.query('insert into lq_private.teacher_assignments(student_id,teacher_id) values ($1,$2)', [uid(1), uid(7)]);
  await db.query("insert into lq_private.teacher_class_setup (teacher_id) values ($1),($2)", [uid(7), uid(8)]);
  await db.query("insert into lq_private.teacher_classes (teacher_id,grade,section) values ($1,7,'Mabini'),($1,8,'Rizal'),($2,7,'Bonifacio')", [uid(7), uid(8)]);
  await install('supabase/changes/school_year_history.sql');
  await install('supabase/changes/student_lifecycle.sql');

  let queue = Promise.resolve();
  function call<T>(actor: number, name: 'student_lifecycle_workspace' | 'student_lifecycle_action' | 'submit_student_deletion_request' | 'division_student_deletion_requests' | 'division_decide_student_deletion', values: unknown[] = []): Promise<T> {
    const next = queue.then(() => asUser(db, uid(actor), async () => {
      const result = await db.query<{ data: T }>(`select public.${name}(${values.map((_, index) => '$' + (index + 1)).join(',')}) data`, values);
      return result.rows[0].data;
    }));
    queue = next.then(() => {}, () => {});
    return next;
  }
  return { db, call };
}
