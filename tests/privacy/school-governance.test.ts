import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { asUser, database, uid } from './harness';
import { privacyAction } from '../../src/server/privacyActions';
import { reportCsv, reportHtml, type MonthlyReport } from '../../src/utils/monthlyReports';
import { manilaReportMonth, principalReportDocument, type PrincipalMonthlyReport } from '../../src/utils/principalMonthlyReport';

const schoolA = 'Alegria Integrated School';
const schoolB = 'Mati National Comprehensive High School';
const period = '2026-11';

test('school participation, principal and teacher boundaries across two schools', async t => {
  const db = await database();
  t.after(() => db.close());
  await db.exec(`
    alter table profiles add column school text, add column learner_id text, add column updated_at timestamptz;
    alter table quest_sessions add column question_ids text[];
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb, email_confirmed_at timestamptz, email_change text, created_at timestamptz default now());
    create table lq_private.guide_rollout (activated_at timestamptz);
    insert into lq_private.guide_rollout values (now()-interval '1 day');
    create table lq_private.guide_receipts (user_id uuid primary key);
    create function lq_private.allocate_class_code() returns text language sql as
     $$select 'LQ-'||upper(left(replace(gen_random_uuid()::text,'-',''),8))$$;
  `);
  const install = async (path: string) => db.exec(await readFile(new URL('../../' + path, import.meta.url), 'utf8'));
  await install('supabase/changes/account_approval_queues.sql');
  await install('scripts/sql/monthly-reports.sql');
  await db.query("update profiles set profile_data='{\"isMainAdmin\":true,\"adminLevel\":\"main\"}' where id=$1", [uid(9)]);
  await install('supabase/changes/school_governance.sql');
  await install('supabase/changes/principal_account_settings.sql');
  await install('supabase/changes/teacher_class_assignments.sql');
  await install('supabase/changes/principal_only_teacher_reviews.sql');

  async function rpc(name: string, values: unknown[] = []) {
    return (await db.query<{ data: any }>(`select public.${name}(${values.map((_, index) => '$' + (index + 1)).join(',')}) data`, values)).rows[0].data;
  }

  const call = (n: number, name: string, values: unknown[] = []) => asUser(db, uid(n), () => rpc(name, values));
  const dashboard = (n: number) => call(n, 'school_governance_dashboard');
  const queue = (n: number) => call(n, 'registration_queue');
  const review = (n: number, applicant: number, approve = true) =>
    call(n, 'review_registration', [uid(applicant), approve ? 'approve' : 'reject', null, {}, 'Verified application']);
  async function register(n: number, role: 'principal' | 'teacher' | 'student', schoolName: string, confirmed = true, details = {}) {
    await db.query('insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values ($1,$2,$3,case when $4 then now() else null end)', [
      uid(n), `registration${n}@example.test`, { lingoquest_registration: {
        role, schoolName, name: `Applicant ${n}`, username: `applicant${n}`, noticeVersion: '2026-11-09-preview-1',
        employeeId: `EMP-${n}`, termsAccepted: true, firstName: 'Applicant', lastName: String(n),
        adminLevel: 'main', isMainAdmin: true, ...details,
      } }, confirmed,
    ]);
  }

  const directory = (await dashboard(9)).schools;
  const a = directory.find((s: { name: string }) => s.name === schoolA);
  const b = directory.find((s: { name: string }) => s.name === schoolB);
  assert.ok(a && b);
  assert.equal(a.approved, false);
  assert.equal(b.approved, false);
  await register(20, 'principal', schoolA, false);
  await register(21, 'principal', schoolB);
  await register(22, 'principal', schoolA);
  await assert.rejects(register(23, 'principal', 'Unknown School'), /Choose a school/);
  await register(30, 'teacher', schoolA);
  await register(31, 'teacher', schoolB);
  await register(32, 'teacher', schoolA, false);
  await register(33, 'teacher', schoolB);

  await t.test('verified division decides school participation and principal appointments', async () => {
    assert.equal((await dashboard(20)).role, 'unassigned');
    assert.equal((await dashboard(10)).role, 'unassigned');
    await assert.rejects(dashboard(1), /School staff access required/);
    await assert.rejects(asUser(db, null, () => rpc('school_governance_dashboard'), 'anon'));
    await assert.rejects(call(20, 'school_set_participation', [a.id, true, 'Unauthorized']), /Division access required/);
    await assert.rejects(call(9, 'school_review_principal', [uid(21), true, 'Verified']), /Approve school participation first/);
    await call(9, 'school_set_participation', [a.id, true, 'Approved for participation']);
    await call(9, 'school_set_participation', [b.id, true, 'Approved for participation']);
    await assert.rejects(call(9, 'school_review_principal', [uid(20), true, 'Verified']), /verify their email first/);
    await db.query('update auth.users set email_confirmed_at=now() where id=$1', [uid(20)]);
    await call(9, 'school_review_principal', [uid(20), true, 'Verified appointment']);
    await call(9, 'school_review_principal', [uid(21), true, 'Verified appointment']);
    await assert.rejects(call(9, 'school_review_principal', [uid(22), true, 'Verified']), /current principal assignment/);
    assert.equal((await dashboard(20)).school, schoolA);
    assert.equal((await dashboard(21)).school, schoolB);
    assert.equal((await call(20, 'privacy_bootstrap')).profile.admin_scope, 'principal');
    assert.equal(await call(20, 'claim_new_account_guide'), true);
    assert.equal(await call(20, 'claim_new_account_guide'), false);
    assert.equal(await call(9, 'claim_new_account_guide'), false);
    await assert.rejects(asUser(db, uid(20), () => db.query('select * from lq_private.school_principals')));
    await assert.rejects(call(20, 'school_review_principal', [uid(22), true, 'Unauthorized']));
  });

  await t.test('only the assigned principal can review a participating school’s teachers', async () => {
    const schoolAQueue = await queue(20);
    assert.deepEqual(schoolAQueue.map((p: { id: string }) => p.id).sort(), [uid(30), uid(32)]);
    assert.equal(schoolAQueue.find((p: { id: string }) => p.id === uid(30)).email_confirmed, true);
    assert.equal(schoolAQueue.find((p: { id: string }) => p.id === uid(32)).email_confirmed, false);
    assert.deepEqual((await queue(21)).map((p: { id: string }) => p.id).sort(), [uid(31), uid(33)]);
    await assert.rejects(review(20, 31), /unavailable for review/);
    await assert.rejects(review(21, 30, false), /unavailable for review/);
    await assert.rejects(review(10, 30), /unavailable for review/);
    assert.deepEqual((await queue(9)).filter((p: { status: string }) => p.status === 'pending'), []);
    await assert.rejects(review(9, 30), /assigned school principal/);
    await assert.rejects(review(20, 32), /verify their email first/);
    await review(20, 30);
    await review(21, 31);
    await review(20, 32, false);
    await review(21, 33, false);
    assert.deepEqual((await dashboard(20)).staff.map((p: { id: string }) => p.id), [uid(30)]);
    assert.deepEqual((await dashboard(21)).staff.map((p: { id: string }) => p.id), [uid(31)]);
    const historyA = (await dashboard(20)).recent_decisions;
    const historyB = (await dashboard(21)).recent_decisions;
    assert.deepEqual(historyA.map((entry: { teacher_name: string; action: string }) => [entry.teacher_name, entry.action]),
      [['Applicant 32', 'teacher_rejected'], ['Applicant 30', 'teacher_approved']]);
    assert.deepEqual(historyB.map((entry: { teacher_name: string }) => entry.teacher_name), ['Applicant 33', 'Applicant 31']);
    assert.deepEqual(Object.keys(historyA[0]).sort(), ['action', 'id', 'occurred_at', 'teacher_name']);
  });

  await t.test('the class code and verified teacher determine student access', async () => {
    const classCode = (await db.query<{ class_code: string }>('select class_code from profiles where id=$1', [uid(30)])).rows[0].class_code;
    await register(40, 'student', schoolB, true, { classCode, gradeLevel: 7, lrn: '123450000001', section: 'Section A' });
    await assert.rejects(review(31, 40), /unavailable for review/);
    await assert.rejects(review(20, 40), /unavailable for review/);
    await review(30, 40);
    const profile = (await db.query<{ school_name: string }>('select school_name from profiles where id=$1', [uid(40)])).rows[0];
    assert.equal(profile.school_name, schoolA);
    assert.deepEqual((await dashboard(20)).staff[0].classes, [{ grade: 7, section: 'Section A', learners: 1 }]);
    assert.deepEqual((await dashboard(21)).staff[0].classes, []);
    assert.doesNotMatch(JSON.stringify(await dashboard(20)), /Applicant 40|123450000001/);
  });

  await t.test('reports and exports use the school assignment and suppress small-group totals', async () => {
    for (const n of [1, 2, 3, 4]) await db.query('insert into lq_private.teacher_assignments values($1,$2)', [uid(n), uid(30)]);
    await db.query('insert into lq_private.teacher_assignments values($1,$2)', [uid(5), uid(31)]);
    await db.query("update profiles set grade_level=7,school_name=$1,created_at='2026-10-01' where role='student'", [schoolB]);
    await db.query(`insert into quest_sessions(user_id,module_id,game_mode,difficulty,next_index,score,finished_at,question_ids)
      values($1,'sample','master','easy',5,4,'2026-11-10',array_fill('item'::text,array[5])),
        ($2,'sample','full','easy',10,8,'2026-11-11',array_fill('item'::text,array[10])),
        ($3,'sample','master','easy',3,2,'2026-11-11',array_fill('item'::text,array[5]))`, [uid(1), uid(5), uid(2)]);
    const report = (n: number, grade = 7, section: string | null = null) => asUser(db, uid(n), () =>
      privacyAction({ action: 'monthlyReport', period, kind: 'games', grade, section }, (name, args) => rpc(name, Object.values(args || {})))) as Promise<MonthlyReport>;
    const own = await report(20);
    const other = await report(21);
    assert.equal(own.school_name, schoolA);
    assert.equal(other.school_name, schoolB);
    assert.deepEqual(own.rows, [{ grade: 7, participants: null, records: null, note: 'Withheld for privacy' }]);
    assert.deepEqual(other.rows, [{ grade: 7, participants: null, records: null, note: 'Withheld for privacy' }]);
    assert.doesNotMatch(JSON.stringify(own), /Private Fixture|student_id|correct_answers|Applicant|123450000001/);
    assert.match(reportCsv(own), /"School","Alegria Integrated School"/);
    assert.match(reportHtml(own), /<dt>School<\/dt><dd>Alegria Integrated School<\/dd>/);
    await assert.rejects(report(20, 7, 'Section A'));
    await assert.rejects(report(10));
    assert.equal((await call(20, 'privacy_admin_summary'))[0].participants, 5);
    assert.equal((await report(30)).rows[0].questions, 5);
    assert.equal((await report(31)).rows[0].questions, 10);
    assert.equal((await report(9)).scope, 'aggregate');
  });

  await t.test('principal dashboard, grade filters and both exports share one masked monthly dataset', async () => {
    const learnerIds = [1, 2, 3, 4, 40].map(uid);
    await db.query(`insert into quest_sessions(user_id,module_id,game_mode,difficulty,next_index,score,finished_at,question_ids)
       select id,'report-fixture','master','easy',5,4,'2026-11-10',array_fill('item'::text,array[5])
       from unnest($1::uuid[]) id`, [learnerIds]);
    await db.query(`insert into lq_private.activity_completions(student_id,activity_id,completed_at)
       select id,'game:report-fixture:master','2026-11-10'
       from unnest($1::uuid[]) id`, [learnerIds]);
    await db.query("insert into lq_private.activity_completions values ($1,'game:report-fixture:picture','2026-11-11')", [uid(1)]);
    await db.query("update profiles set grade_level=8 where id=$1", [uid(6)]);
    await db.query("insert into lq_private.teacher_assignments values($1,$2)", [uid(6), uid(30)]);

    const report = (n: number, grade: number | null = null, month = period, kind = 'all') => asUser(db, uid(n), () =>
      privacyAction({ action: 'principalReport', period: month, kind, grade }, (name, args) => rpc(name, Object.values(args || {})))) as Promise<PrincipalMonthlyReport>;
    const selected = await report(20, 7);
    assert.equal(selected.period, period);
    assert.equal(selected.school_name, schoolA);
    assert.equal(selected.in_progress, selected.period === manilaReportMonth(new Date(selected.generated_at)));
    assert.deepEqual(selected.summary, {state:'available',enrolled:5,learners:5,games:6,activities:6});
    assert.equal((await report(20, 7, period, 'games')).summary.learners, 5);
    const overall = await report(20);
    assert.equal(overall.summary.state, 'withheld');
    assert.equal(overall.summary.games, null, 'school total cannot be combined with Grade 7 to recover Grade 8');
    assert.deepEqual(overall.grades.map(row => [row.grade, row.state]), [
      [7, 'available'], [8, 'withheld'], [9, 'no_data'], [10, 'no_data'],
    ]);
    assert.equal(overall.grades[1].enrolled, null);
    assert.equal((await report(21)).summary.state, 'withheld');
    assert.doesNotMatch(JSON.stringify(overall), /Private Fixture|student_id|correct_answers|00000000-|Mati National/);

    const historical = await report(20, 7, '2026-10');
    assert.ok(!historical.in_progress);
    assert.deepEqual(historical.trend.map(point => [point.period, point.state, point.learners]), [
      ['2026-08', 'no_data', null], ['2026-09', 'no_data', null], ['2026-10', 'available', 0],
    ]);
    const exportData = principalReportDocument(overall);
    assert.equal(exportData.summary?.[0].value, 'Withheld for privacy');
    assert.match(reportCsv(exportData), /"Grade 8","Withheld for privacy","Withheld for privacy"/);
    assert.match(reportHtml(exportData), /Grade 8<\/td><td>Withheld for privacy<\/td>/);
    assert.match(reportCsv(exportData), /Three-month trend/);
    assert.match(reportHtml(exportData), /Three-month trend/);
    assert.match(reportHtml(exportData), /Alegria Integrated School/);

    await assert.rejects(report(9), /Approved school assignment required/);
    await assert.rejects(report(30), /Approved school assignment required/);
    await assert.rejects(report(1), /Approved school assignment required/);
    await assert.rejects(report(20, null, '2100-12'), /Choose a current or past month/);
    await assert.rejects(asUser(db, null, () => rpc('principal_monthly_report', [period,'all',null]), 'anon'));
    for (const filter of [{section:'Section A'}, {school:'Other school'}, {grade:6}, {kind:'scores'}]) {
      await assert.rejects(privacyAction({action:'principalReport', period, kind:'all', ...filter}, async () => []));
    }
  });

  await t.test('individual records require a valid grant within the assigned school', async () => {
    await assert.rejects(call(20, 'privacy_individual_report', [uid(1)]));
    await db.query(`insert into lq_private.individual_access_grants values
      ($1,$2,'Authorized support',$4,now()+interval '1 day'),($1,$3,'Out of school',$4,now()+interval '1 day')`,
      [uid(20), uid(1), uid(5), uid(9)]);
    assert.equal((await call(20, 'privacy_individual_report', [uid(1)])).student.id, uid(1));
    await assert.rejects(call(20, 'privacy_individual_report', [uid(5)]));
    const rows = await asUser(db, uid(20), () => db.query('select user_id from student_progress'));
    assert.deepEqual(rows.rows, [{ user_id: uid(1) }]);
  });

  await t.test('personal settings, verified email and division-owned corrections keep school scope', async () => {
    const settings = await call(20, 'staff_account_settings');
    assert.equal(settings.school, schoolA);
    assert.equal(settings.email, 'registration20@example.test');
    assert.equal(settings.email_verified, true);
    assert.equal(settings.employee_id, 'EMP-20');
    for (const n of [1, 9, 10]) await assert.rejects(call(n, 'staff_account_settings'), /Staff account access required/);
    const teacher = await call(30, 'staff_update_profile', ['Updated Teacher', null, 'English']);
    assert.equal(teacher.department, 'English');
    assert.equal(teacher.school, schoolA);
    await assert.rejects(asUser(db, null, () => rpc('staff_account_settings'), 'anon'));
    await assert.rejects(call(20, 'staff_update_profile', ['A', 'abc']), /valid display name/);
    const edited = await call(20, 'staff_update_profile', ['New Display Name', '+639123456789']);
    assert.equal(edited.display_name, 'New Display Name');
    assert.equal(edited.contact_number, '+639123456789');
    assert.equal(edited.username, settings.username);
    assert.equal(edited.school, settings.school);
    assert.equal(edited.employee_id, settings.employee_id);
    assert.equal((await call(21, 'staff_account_settings')).display_name, 'Applicant 21');

    await db.query("update auth.users set email_change='verified-new@example.test' where id=$1", [uid(20)]);
    const pending = await call(20, 'staff_account_settings');
    assert.equal(pending.email, 'registration20@example.test');
    assert.equal(pending.pending_email, 'verified-new@example.test');
    await db.query("update auth.users set email=email_change,email_change=null where id=$1", [uid(20)]);
    assert.equal((await call(20, 'staff_account_settings')).email, 'verified-new@example.test');
    assert.equal((await call(20, 'privacy_bootstrap')).profile.email, 'verified-new@example.test');
    await db.query("update auth.users set email='other-role@example.test' where id=$1", [uid(30)]);
    assert.equal((await call(30, 'privacy_bootstrap')).profile.email, 'other-role@example.test');

    await call(20, 'principal_submit_correction', ['employee_id', 'Please check the employee ID against the division records.']);
    await assert.rejects(call(20, 'principal_submit_correction', ['employee_id', 'A second correction for the same field.']), /already pending/);
    await assert.rejects(call(21, 'division_principal_corrections'), /Division access required/);
    assert.deepEqual((await call(21, 'staff_account_settings')).requests, []);
    const requests = await call(9, 'division_principal_corrections');
    assert.equal(requests.length, 1);
    assert.equal(requests[0].school, schoolA);
    assert.equal(requests[0].field, 'employee_id');
    await assert.rejects(call(20, 'division_respond_principal_correction', [requests[0].id,'Self-approval attempt','NEW-E20']), /Division access required/);
    await call(9, 'division_respond_principal_correction', [requests[0].id,'Verified against the division records.','NEW-E20']);
    const reviewed = await call(20, 'staff_account_settings');
    assert.equal(reviewed.employee_id, 'NEW-E20');
    assert.equal(reviewed.requests[0].response, 'Verified against the division records.');
    assert.ok(reviewed.requests[0].responded_at);
    assert.deepEqual(await call(9, 'division_principal_corrections'), []);
    await assert.rejects(asUser(db, uid(20), () => db.query('select * from lq_private.principal_correction_requests')));
  });

  await t.test('application history searches and filters decisions within the assigned school', async () => {
    const history = await call(20, 'principal_teacher_history', ['', 'all', 0]);
    assert.deepEqual(history.entries.map((row: { teacher_name: string }) => row.teacher_name), ['Applicant 32', 'Updated Teacher']);
    assert.equal(history.total, 2);
    assert.equal((await call(20, 'principal_teacher_history', ['updated teacher', 'approved', 0])).total, 1);
    assert.equal((await call(20, 'principal_teacher_history', ['applicant 31', 'all', 0])).total, 0);
    assert.equal((await call(20, 'principal_teacher_history', ['', 'declined', 0])).entries[0].teacher_name, 'Applicant 32');
    assert.deepEqual((await call(20, 'principal_teacher_history', ['', 'all', 1])).entries, []);
    await assert.rejects(call(30, 'principal_teacher_history', ['', 'all', 0]), /Principal access required/);
    await assert.rejects(call(20, 'principal_teacher_history', ['', 'staff', 0]), /Invalid history filters/);
  });

  await t.test('class setup, registration, transfer and reporting stay within the school', async () => {
    const oldCode = (await db.query<{ class_code: string }>('select class_code from profiles where id=$1', [uid(30)])).rows[0].class_code;
    const lookup = () => asUser(db, null, () => rpc('class_code_enrollment', [oldCode]), 'anon');
    const primary = { grade: 7, section: 'Section A' };
    const extra = { grade: 8, section: 'Mabini' };
    assert.equal((await lookup()).configured, false);
    await assert.rejects(call(21, 'save_teaching_assignments', [uid(30), JSON.stringify([primary])]), /unavailable/);
    await assert.rejects(call(30, 'save_teaching_assignments', [uid(30), JSON.stringify([primary])]), /unavailable/);
    await assert.rejects(call(20, 'save_teaching_assignments', [uid(30), JSON.stringify([extra])]), /Transfer the class first/);
    const schoolTeachers = await call(20, 'teaching_assignments', [null]);
    assert.ok(schoolTeachers[uid(30)]);
    assert.equal(schoolTeachers[uid(31)], undefined);
    await assert.rejects(call(30, 'teaching_assignments', [null]), /School staff access required/);
    const suggested = schoolTeachers[uid(30)].suggested
      .map(({ grade, section }: { grade: number; section: string }) => ({ grade, section }));
    const assignments = [...suggested, extra].sort((a, b) => a.grade - b.grade || a.section.localeCompare(b.section));
    await call(20, 'save_teaching_assignments', [uid(30), JSON.stringify(assignments)]);
    assert.deepEqual((await lookup()).classes, assignments);
    assert.equal((await call(20, 'teaching_assignments', [uid(30)])).classes.find((row: { section: string }) => row.section === 'Mabini').learners, 0);
    await assert.rejects(call(21, 'teaching_assignments', [uid(30)]), /unavailable/);
    const details = { classCode: oldCode, gradeLevel: 7, lrn: '123450000098' };
    await assert.rejects(register(98, 'student', schoolA, true, { ...details, section: 'Unknown' }), /Choose a grade and section/);
    await register(98, 'student', schoolB, true, { ...details, section: 'section a' });
    await assert.rejects(call(30, 'review_registration', [uid(98), 'approve', null, { gradeLevel: 10 }, 'Verification']), /Choose a grade and section/);
    assert.deepEqual((await db.query('select school_name,section from profiles where id=$1', [uid(98)])).rows[0], { school_name: schoolA, section: 'Section A' });

    await register(95, 'teacher', schoolA);
    await call(20, 'approve_teacher_with_classes', [uid(95), 'Verified new teacher', '[]']);
    const newCode = (await db.query<{ class_code: string }>('select class_code from profiles where id=$1', [uid(95)])).rows[0].class_code;
    await assert.rejects(register(99, 'student', schoolA, true, { ...details, lrn: '123450000099', classCode: newCode, section: 'Section A' }), /Choose a grade and section/);
    const classA = (await call(30, 'teaching_assignments', [uid(30)])).classes.find((row: { grade: number; section: string }) => row.grade === 7 && row.section === 'Section A');
    assert.ok(classA.learners >= 2);
    await assert.rejects(call(21, 'transfer_teaching_class', [classA.id, uid(95), classA.learners]), /Choose another approved teacher/);
    await assert.rejects(call(20, 'transfer_teaching_class', [classA.id, uid(95), classA.learners - 1]), /count changed/);
    const before = (await db.query('select * from student_progress where user_id=$1', [uid(40)])).rows;
    await db.query('insert into student_progress (user_id,xp) values ($1,123) on conflict (user_id) do nothing', [uid(40)]);
    const progress = (await db.query('select * from student_progress where user_id=$1', [uid(40)])).rows;
    assert.ok(progress.length && progress.length >= before.length);
    await call(20, 'transfer_teaching_class', [classA.id, uid(95), classA.learners]);
    assert.deepEqual((await lookup()).classes, assignments.filter(item => item.grade !== primary.grade || item.section !== primary.section));
    assert.deepEqual((await db.query('select * from student_progress where user_id=$1', [uid(40)])).rows, progress);
    assert.ok((await queue(95)).some((entry: { id: string }) => entry.id === uid(98)));
    assert.ok(!(await queue(30)).some((entry: { id: string }) => entry.id === uid(98)));
    assert.equal(await asUser(db, uid(95), async () => (await db.query<{ allowed: boolean }>('select lq_private.can_read_performance($1) allowed', [uid(40)])).rows[0].allowed), true);
    assert.equal(await asUser(db, uid(30), async () => (await db.query<{ allowed: boolean }>('select lq_private.can_read_performance($1) allowed', [uid(40)])).rows[0].allowed), false);
    assert.ok((await dashboard(9)).audit.some((entry: { action: string }) => entry.action === 'teaching_class_transferred'));
  });

  await t.test('school-year drafts and approved learner edits preserve dated report ownership', async () => {
    await install('supabase/changes/school_year_history.sql');
    const formerTeacher = 95;
    const receivingTeacher = 30;
    const student = 40;
    const edit = (actor: number, values: object) => call(actor, 'save_classroom_student', [uid(student), values]);
    await assert.rejects(edit(31, { name: 'Wrong School' }), /unavailable/);
    await assert.rejects(edit(20, { name: 'Principal Attempt' }), /unavailable/);
    await assert.rejects(edit(formerTeacher, { gradeLevel: 10, section: 'Unassigned' }), /Choose a grade and section/);
    await assert.rejects(edit(formerTeacher, { schoolName: schoolB }), /arrange a school transfer/);
    assert.equal((await edit(formerTeacher, { name: 'Confirmed Learner' })).display_name, 'Confirmed Learner');

    await call(formerTeacher, 'review_registration', [uid(98), 'approve', null, {}, 'Verified registration']);
    const currentDate = (await db.query<{ today: string; year: number; month: string }>(`
      select to_char(now() at time zone 'Asia/Manila','YYYY-MM-DD') today,
        extract(year from now() at time zone 'Asia/Manila')::int as year,
        to_char(now() at time zone 'Asia/Manila','YYYY-MM') as month
    `)).rows[0];
    const state = await call(20, 'school_year_dashboard');
    assert.equal(state.draft, null);
    assert.ok(state.roster.some((row: { id: string }) => row.id === uid(student)));
    assert.ok(!(await call(21, 'school_year_dashboard')).roster.some((row: { id: string }) => row.id === uid(student)));
    const newClasses = [7, 8, 9, 10].map(grade => ({ teacherId: uid(receivingTeacher), grade, section: 'Next Year' }));
    const placements = state.roster.map((row: { id: string; grade: number }) => ({
      studentId: row.id, ...(row.grade === 10 ? { status: 'complete' } :
        { status: 'placed', ...newClasses.find(item => item.grade === Math.min(row.grade + 1, 10)) }),
    }));
    const save = (actor: number, effective: string, year: number, revision: number, plans = placements) =>
      call(actor, 'save_school_year', [year, effective, JSON.stringify(newClasses), JSON.stringify(plans), revision]);
    await assert.rejects(save(9, currentDate.today, currentDate.year, 0), /School access required/);
    await assert.rejects(save(21, currentDate.today, currentDate.year, 0), /approved teacher/);
    await assert.rejects(save(20, currentDate.today, currentDate.year, 0, [{ studentId: uid(student), status: 'complete' }]), /Check the draft placements/);
    const futureYear = currentDate.year + 1;
    const revision = await save(20, futureYear + '-01-01', futureYear, 0);
    await assert.rejects(call(20, 'activate_school_year', [revision]), /effective date/);
    await assert.rejects(save(20, currentDate.today, currentDate.year, 0), /draft changed/);
    const nextRevision = await save(20, currentDate.today, currentDate.year, revision);
    const teacherPlan = await call(receivingTeacher, 'school_year_dashboard');
    assert.ok(teacherPlan.classes.every((item: { teacherId: string }) => item.teacherId === uid(receivingTeacher)));
    assert.ok(teacherPlan.learners.some((item: { id: string }) => item.id === uid(student)));
    assert.deepEqual((await call(formerTeacher, 'school_year_dashboard')).learners, []);
    const division = await call(9, 'school_year_dashboard', [a.id]);
    assert.equal(division[0].activated, null);
    assert.equal(typeof division[0].placements, 'number');

    const progress = (await db.query('select * from student_progress where user_id=$1',[uid(student)])).rows;
    await assert.rejects(call(21, 'activate_school_year', [nextRevision]), /Review and save/);
    await call(20, 'activate_school_year', [nextRevision]);
    await assert.rejects(call(20, 'activate_school_year', [nextRevision]), /Review and save/);
    const profile = (await db.query('select grade_level,section,teacher_id from profiles where id=$1',[uid(student)])).rows[0];
    assert.deepEqual(profile, { grade_level: 8, section: 'Next Year', teacher_id: uid(receivingTeacher) });
    assert.deepEqual((await db.query('select * from student_progress where user_id=$1',[uid(student)])).rows, progress);
    // Use the recorded transfer boundary. Separate statements in the fixture can
    // receive the same timestamp, which makes insertion order an unreliable clock.
    const { rows: transfers } = await db.query<{
      beforeAt: string; transferAt: string; formerMonth: string; receivingMonth: string;
    }>(`
      select (former.ends_at - interval '1 microsecond')::text as "beforeAt",
        receiving.starts_at::text as "transferAt",
        to_char((former.ends_at - interval '1 microsecond') at time zone 'Asia/Manila', 'YYYY-MM') as "formerMonth",
        to_char(receiving.starts_at at time zone 'Asia/Manila', 'YYYY-MM') as "receivingMonth"
      from lq_private.enrollment_history former
      join lq_private.enrollment_history receiving
        on receiving.student_id=former.student_id and receiving.starts_at=former.ends_at
      where former.student_id=$1 and former.teacher_id=$2 and former.grade=7 and former.section='Section A'
        and receiving.teacher_id=$3 and receiving.grade=8 and receiving.section='Next Year'
        and receiving.ends_at is null
    `, [uid(student), uid(formerTeacher), uid(receivingTeacher)]);
    assert.equal(transfers.length, 1, 'the new enrollment begins where the old enrollment ends');
    const { beforeAt, transferAt, formerMonth, receivingMonth } = transfers[0];

    await db.query(`
      insert into lq_private.activity_completions (student_id,activity_id,completed_at)
      values ($1,'year:history:before',$2), ($1,'year:history:after',$3)
    `, [uid(student), beforeAt, transferAt]);
    await db.query(`
      insert into public.quest_sessions (user_id,module_id,game_mode,difficulty,next_index,score,finished_at,question_ids)
      values ($1,'year-history-before','pictureHunt','easy',1,1,$2,array['before']),
             ($1,'year-history-after','pictureHunt','easy',1,1,$3,array['after'])
    `, [uid(student), beforeAt, transferAt]);

    const former = await call(formerTeacher, 'privacy_monthly_report', [formerMonth,'activities',7,'Section A']);
    const current = await call(receivingTeacher, 'privacy_monthly_report', [receivingMonth,'activities',8,'Next Year']);
    const activities = (report: { rows: { activity: string; grade: number }[] }) => report.rows
      .filter(row => row.activity.startsWith('year:history:')).map(row => [row.activity, row.grade]);
    assert.deepEqual(activities(former), [['year:history:before',7]]);
    assert.deepEqual(activities(current), [['year:history:after',8]]);
    if (formerMonth !== receivingMonth) {
      assert.deepEqual(activities(await call(formerTeacher, 'privacy_monthly_report', [receivingMonth,'activities',7,'Section A'])), []);
      assert.deepEqual(activities(await call(receivingTeacher, 'privacy_monthly_report', [formerMonth,'activities',8,'Next Year'])), []);
    }
    const formerGames = await call(formerTeacher, 'privacy_monthly_report', [formerMonth,'games',7,'Section A']);
    const currentGames = await call(receivingTeacher, 'privacy_monthly_report', [receivingMonth,'games',8,'Next Year']);
    const games = (report: { rows: { module: string; grade: number }[] }) => report.rows
      .filter(row => row.module.startsWith('year-history-')).map(row => [row.module, row.grade]);
    assert.deepEqual(games(formerGames), [['year-history-before',7]]);
    assert.deepEqual(games(currentGames), [['year-history-after',8]]);
    assert.ok((await call(20, 'principal_monthly_report', [receivingMonth,'all',null])).enrollment_history_note);
    assert.ok((await call(9, 'privacy_monthly_report', [receivingMonth,'activities',null,null])).rows.length > 0);
    const archive = await call(20, 'school_year_archived_roster', [currentDate.year]);
    assert.ok(archive.some((item: { id: string; grade: number; section: string }) => item.id === uid(student) && item.grade===7 && item.section==='Section A'));
    await assert.rejects(call(21, 'school_year_archived_roster', [currentDate.year]), /archived roster is unavailable/);
    await assert.rejects(call(receivingTeacher, 'school_year_archived_roster', [currentDate.year]), /School access required/);
  });

  await t.test('pausing or reassigning a school immediately revokes principal permissions', async () => {
    await call(9, 'school_set_participation', [a.id, false, 'Participation paused']);
    assert.equal((await dashboard(20)).role, 'unassigned');
    await assert.rejects(call(20, 'staff_account_settings'), /Staff account access required/);
    await assert.rejects(call(20, 'privacy_admin_summary'), /Administrator access required/);
    await assert.rejects(call(20, 'principal_monthly_report', [period, 'all', null]), /Approved school assignment required/);
    await assert.rejects(call(20, 'privacy_individual_report', [uid(1)]));
    assert.deepEqual(await queue(20), []);
    await call(9, 'school_set_participation', [a.id, true, 'Participation resumed']);
    await call(9, 'school_remove_principal', [a.id, uid(20), 'A new principal was appointed']);
    await call(9, 'school_review_principal', [uid(22), true, 'Verified successor']);
    assert.equal((await dashboard(20)).role, 'unassigned');
    await assert.rejects(review(20, 32), /Staff access required/);
    assert.equal((await dashboard(22)).school, schoolA);
    assert.equal((await dashboard(21)).school, schoolB);
    assert.ok((await dashboard(9)).audit.some((entry: { action: string }) => entry.action === 'principal_unassigned'));
  });

  await t.test('legacy teacher applications wait for a principal instead of falling back to division', async () => {
    const school = 'Badas National High School';
    const target = (await dashboard(9)).schools.find((row: { name: string }) => row.name === school);
    assert.ok(target && !target.principalId);
    await register(96, 'teacher', school);
    await db.query("update profiles set profile_data=profile_data-'registrationReviewer' where id=$1", [uid(96)]);
    assert.ok(!(await queue(9)).some((row: { id: string }) => row.id === uid(96)));
    await assert.rejects(review(9, 96), /assigned school principal/);
    await assert.rejects(review(9, 96, false), /assigned school principal/);

    await register(97, 'principal', school);
    await call(9, 'school_set_participation', [target.id, true, 'Approve participation']);
    await call(9, 'school_review_principal', [uid(97), true, 'Verified principal']);
    assert.ok((await queue(97)).some((row: { id: string }) => row.id === uid(96)));
    await review(97, 96);
    assert.equal((await dashboard(97)).staff.find((row: { id: string }) => row.id === uid(96))?.status, 'approved');
  });

  await t.test('staff changes persist with role checks and are recorded in the activity log', async () => {
    await install('supabase/changes/staff_operations.sql');
    const faculty = 30;
    const learner = 40;
    assert.equal(await call(faculty, 'set_classroom_learner_activity', [uid(learner), false]), false);
    assert.ok((await call(faculty, 'classroom_inactive_learner_ids')).includes(uid(learner)));
    await assert.rejects(call(31, 'set_classroom_learner_activity', [uid(learner), true]), /unavailable/);
    assert.deepEqual(await call(31, 'classroom_inactive_learner_ids'), []);
    assert.equal(await call(faculty, 'set_classroom_learner_activity', [uid(learner), true]), true);
    await assert.rejects(call(22, 'division_set_account_status', [uid(faculty), 'suspend', 'Unauthorized']), /Division access required/);
    await assert.rejects(call(9, 'division_set_account_status', [uid(9), 'suspend', 'Protected account']), /unavailable/);
    await assert.rejects(call(9, 'division_set_account_status', [uid(learner), 'suspend', 'No active grant']), /unavailable/);
    assert.equal(await call(9, 'division_set_account_status', [uid(faculty), 'suspend', 'Verified security incident']), 'suspended');
    assert.equal((await db.query<{status:string}>('select status from profiles where id=$1',[uid(faculty)])).rows[0].status,'suspended');
    assert.equal(await call(9, 'division_set_account_status', [uid(faculty), 'archive', 'Retain records while access is closed']), 'suspended');
    assert.equal(await call(9, 'division_set_account_status', [uid(faculty), 'restore', null]), 'approved');

    const payload={category:'help_inquiry',priority:'medium',targetArea:'Classroom',subject:'Sample feedback',message:'Please check the roster.'};
    const submitted=await call(faculty,'submit_support_feedback',[payload]);
    assert.equal(submitted.userRole,'teacher');
    await assert.rejects(call(22,'division_support_feedback'),/Division access required/);
    assert.equal((await call(9,'division_support_feedback'))[0].id,submitted.id);
    assert.equal((await call(9,'division_update_feedback',[submitted.id,'resolved','Resolved in the preview'])).status,'resolved');
    await call(9,'division_update_feedback',[submitted.id,'archive',null]);
    assert.deepEqual(await call(9,'division_support_feedback'),[]);
    await assert.rejects(call(22,'division_activity_log'),/Division access required/);
    const audit=await call(9,'division_activity_log');
    for(const action of ['teacher_suspended','teacher_archived','teacher_reactivated','feedback_archived','classroom_status_changed']) {
      assert.ok(audit.some((row:{action:string})=>row.action===action),action);
    }
  });

  await t.test('revised notice works for each role and preserves earlier receipts and signup', async () => {
    await install('supabase/changes/pending_applicant_notice.sql');
    await install('supabase/changes/privacy_notice_20261201.sql');
    const version = '2026-12-01-review-2';
    const previous = '2026-11-09-preview-1';
    for (const id of [9, 22, 30, 40]) {
      assert.equal((await call(id, 'privacy_notice_status', [version])).acknowledged, false);
      await call(id, 'privacy_acknowledge_notice', [version, false]);
      assert.equal((await call(id, 'privacy_notice_status', [version])).acknowledged, true);
    }
    assert.equal((await call(22, 'privacy_notice_status', [previous])).acknowledged, true);
    assert.equal((await call(22, 'privacy_notice_status')).acknowledged, true);
    assert.equal((await db.query<{terms_accepted_at: string | null}>(
      'select terms_accepted_at from lq_private.notice_acknowledgements where user_id=$1 and notice_version=$2',
      [uid(22), version]
    )).rows[0].terms_accepted_at, null);
    await assert.rejects(asUser(db, null, () => rpc('privacy_notice_status', [version]), 'anon'));
    await assert.rejects(call(9, 'privacy_acknowledge_notice', ['invented-version', false]), /Invalid notice version/);
    assert.deepEqual(await privacyAction({action:'noticeStatus',version},async (name,args)=>({name,args})),
      {name:'privacy_notice_status',args:{p_version:version}});
    await register(81, 'principal', schoolA, true, { noticeVersion: version });
    assert.equal((await call(81, 'privacy_notice_status', [version])).acknowledged, true);
    await register(82, 'teacher', schoolA, true, { noticeVersion: version });
    assert.equal((await call(82, 'privacy_notice_status', [version])).acknowledged, true);
    await register(83, 'teacher', schoolA);
    assert.equal((await call(83, 'privacy_notice_status')).acknowledged, true);
    await assert.rejects(register(84, 'teacher', schoolA, true, { noticeVersion: 'invented-version' }), /Invalid registration details/);
  });
});
