import { StudentLifecycle } from './StudentLifecycle';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, CalendarDays, ChartNoAxesColumn, CheckCircle2, ClipboardList, Clock3, Compass, KeyRound, LayoutDashboard, Mail, School, ShieldCheck, Users, X } from 'lucide-react';
import { approveTeacherWithClasses, loadSchoolTeachingAssignments, saveRegistrationReview, type GradeSection } from '../services/registrationService';
import { TeachingClassFields } from './TeachingClassFields';
import { PrincipalTeachingAssignments } from './PrincipalTeachingAssignments';
import type { TeacherAccount } from '../types/lingoquest';
import { AudioSettings } from './AudioSettings';
import { DashboardGuide } from './DashboardGuide';
import { InabelHeaderStrip } from './InabelHeaderStrip';
import { PrincipalRejectedTeacherQueue } from './PrincipalRejectedTeacherQueue';
import { PrincipalTeacherHistory } from './PrincipalTeacherHistory';
import { SchoolYearRollover } from './SchoolYearRollover';
import { PrincipalMonthlyReports } from './PrincipalMonthlyReports';

type ClassGroup = { grade: number | null; section: string; learners: number };
type SchoolTeacher = { id: string; name: string; email: string; status: string; classes: ClassGroup[] };
type TeacherDecision = { id: number; teacher_name: string; action: 'teacher_approved' | 'teacher_rejected'; occurred_at: string };

export type PrincipalSchoolData = {
  role: 'principal';
  school: string;
  staff: SchoolTeacher[];
  recent_decisions?: TeacherDecision[];
};

const sections = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'applications', label: 'Applications', icon: ClipboardList, target: 'principal-applications' },
  { id: 'staff', label: 'Teachers & Classes', icon: Users, target: 'principal-staff' },
  { id: 'learners', label: 'Learners', icon: Users },
  { id: 'school-year', label: 'School Year', icon: CalendarDays, target: 'principal-school-year' },
  { id: 'reports', label: 'School Performance Analytics', icon: ChartNoAxesColumn, target: 'principal-reports' },
] as const;

type Section = typeof sections[number]['id'] | 'credentials';

const schoolDate = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' });
const card = 'linocut-card rounded-3xl border-2 border-[#231F20] bg-white p-4 sm:p-6';
const action = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-sky-300 bg-white px-4 py-2 text-sm font-bold text-sky-950 transition-colors hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:opacity-50';
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sky-800 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:opacity-50';

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : schoolDate.format(date);
}

function VerificationStatus({ confirmed }: { confirmed?: boolean }) {
  const label = confirmed === true ? 'Email verified' : confirmed === false ? 'Email verification pending' : 'Verification unavailable';
  const Icon = confirmed ? CheckCircle2 : Clock3;
  return (
    <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${confirmed
      ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-950'}`}>
      <Icon size={14} aria-hidden="true" />{label}
    </span>
  );
}

function ReviewTeacherDialog({ teacher, onClose, onSaved }: {
  teacher: TeacherAccount;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [decision, setDecision] = useState<'approve' | 'reject' | ''>('');
  const [note, setNote] = useState('');
  const [classes, setClasses] = useState<GradeSection[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canApprove = teacher.emailConfirmed === true;

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !decision || note.trim().length < 3 || (decision === 'approve' && !canApprove)) return;
    setBusy(true);
    setError('');
    try {
      if (decision === 'approve') {
        await approveTeacherWithClasses(teacher.id, note.trim(), classes);
      } else {
        await saveRegistrationReview(teacher.id, decision, { note: note.trim() });
      }
      onSaved(decision === 'approve' ? `${teacher.name} was approved.` : `${teacher.name}’s application was declined.`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'This decision could not be saved. Please try again.');
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
      className="linocut-card m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl bg-white text-slate-900 backdrop:bg-[#07192f]/75"
    >
      <InabelHeaderStrip variant="royal" label="Teacher application" />
      <div className="space-y-4 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <h2 id={titleId} className="break-words font-display text-2xl font-bold">{teacher.name}</h2>
            <VerificationStatus confirmed={teacher.emailConfirmed} />
          </div>
          <button type="button" autoFocus aria-label="Close application" onClick={onClose} disabled={busy}
            className="grid size-11 shrink-0 place-items-center rounded-xl border border-slate-200 text-sky-900 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-sky-600 disabled:opacity-50">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <dl className="grid gap-3 rounded-xl bg-sky-50 p-4 text-sm sm:grid-cols-2">
          {[
            ['School', teacher.schoolName],
            ['Employee ID', teacher.employeeId],
            ['Registered email', teacher.depEdEmail],
            ['Submitted', formatDate(teacher.joinedDate)],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-slate-600">{label}</dt>
              <dd className="break-words font-semibold">{value || 'Unavailable'}</dd>
            </div>
          ))}
        </dl>
        <form className="space-y-4" onSubmit={save}>
          <fieldset disabled={busy} className="space-y-2">
            <legend className="mb-2 text-sm font-bold">Decision</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex min-h-11 items-center gap-2 rounded-lg border border-emerald-200 px-3 text-sm font-semibold has-[:disabled]:opacity-60 has-[:checked]:bg-emerald-50">
                <input type="radio" name="teacher-decision" checked={decision === 'approve'} disabled={!canApprove}
                  onChange={() => setDecision('approve')} /> Approve teacher
              </label>
              <label className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-semibold has-[:checked]:bg-slate-100">
                <input type="radio" name="teacher-decision" checked={decision === 'reject'}
                  onChange={() => setDecision('reject')} /> Decline application
              </label>
            </div>
            {!canApprove && <p className="text-sm text-amber-950">Approval becomes available after the teacher verifies their email.</p>}
          </fieldset>
          {decision === 'approve' && (
            <TeachingClassFields classes={classes} onChange={setClasses} disabled={busy} />
          )}
          <label className="block text-sm font-semibold">Reason for decision
            <textarea value={note} onChange={event => setNote(event.target.value)} minLength={3} maxLength={500} required disabled={busy}
              className="mt-1 block min-h-24 w-full rounded-xl border border-sky-300 p-3 font-normal focus-visible:outline-2 focus-visible:outline-sky-600" />
          </label>
          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={action} disabled={busy} onClick={onClose}>Cancel</button>
            <button type="submit" className={primary} disabled={busy || !decision || note.trim().length < 3 || (decision === 'approve' && !canApprove)}>
              {busy ? 'Saving…' : decision === 'approve' ? (classes.length ? 'Approve & Assign' : 'Approve · Awaiting assignment') : 'Save decision'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

function ApplicationList({ teachers, queueReady, queueError, onReview, onRetry }: {
  teachers: TeacherAccount[];
  queueReady: boolean;
  queueError: string;
  onReview: (teacherId: string) => void;
  onRetry: () => Promise<unknown>;
}) {
  if (queueError) return <div className="space-y-2"><p role="alert" className="text-sm text-red-800">{queueError}</p>
    <button type="button" className={action} onClick={() => void onRetry()}>Refresh applications</button></div>;
  if (!queueReady) return <p role="status" className="text-sm text-slate-600">Checking for new applications…</p>;
  if (!teachers.length) return (
    <div className="flex gap-3 rounded-xl bg-emerald-50 p-4">
      <CheckCircle2 className="shrink-0 text-emerald-700" size={20} aria-hidden="true" />
      <div><p className="font-bold text-emerald-950">You’re caught up</p><p className="text-sm text-emerald-950">There are no pending teacher applications for your school.</p></div>
    </div>
  );

  return (
    <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
      {teachers.map(teacher => (
        <li key={teacher.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="min-w-0 space-y-1.5">
            <p className="break-words font-bold text-slate-900">{teacher.name}</p>
            <p className="text-sm text-slate-600">Submitted {formatDate(teacher.joinedDate)}</p>
            <VerificationStatus confirmed={teacher.emailConfirmed} />
          </div>
          <button type="button" className={`${action} sm:shrink-0`} onClick={() => onReview(teacher.id)} aria-label={`Review ${teacher.name}`}>
            Review <ArrowRight size={16} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function PrincipalDashboard({ accountId, principalName, principalEmail, onPreviewMap, accountSettings, settingsRequest, schoolData, pendingTeachers, queueError, queueReady, onRefreshQueue, onDecisionSaved }: {
  accountId: string;
  principalName: string;
  principalEmail: string;
  onPreviewMap: () => void;
  accountSettings: ReactNode;
  settingsRequest: { help: boolean } | null;
  schoolData: PrincipalSchoolData;
  pendingTeachers: TeacherAccount[];
  queueError: string;
  queueReady: boolean;
  onRefreshQueue: () => Promise<unknown>;
  onDecisionSaved: () => Promise<unknown>;
}) {
  const [section, setSection] = useState<Section>('overview');
  const [showMoreSections, setShowMoreSections] = useState(false);
  useEffect(() => { if (settingsRequest) setSection('credentials'); }, [settingsRequest]);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const tabRefs = useRef<Partial<Record<Section, HTMLButtonElement | null>>>({});
  const teachers = pendingTeachers.filter(teacher => teacher.status === 'pending' && teacher.schoolName === schoolData.school);
  const reviewing = teachers.find(teacher => teacher.id === reviewId);
  const pendingCount = queueReady && !queueError ? teachers.length : null;
  const activeStaff = schoolData.staff.filter(teacher => teacher.status === 'approved');
  const [classOverview, setClassOverview] = useState<{ confirmed: number; toConfirm: number }>();
  useEffect(() => {
    if (section !== 'overview') return;
    let active = true;
    loadSchoolTeachingAssignments().then(result => {
      if (!active) return;
      const staff = Object.values(result);
      setClassOverview({
        confirmed: staff.reduce((count, teacher) => count + teacher.classes.length, 0),
        toConfirm: staff.filter(teacher => !teacher.configured || !teacher.classes.length).length,
      });
    }).catch(() => { if (active) setClassOverview(undefined); });
    return () => { active = false; };
  }, [section, accountId, schoolData]);

  const recentDecisions = schoolData.recent_decisions ?? [];

  function navigate(next: Section) {
    setSection(next);
    tabRefs.current[next]?.focus();
  }

  const applications = (limit: number) => <ApplicationList
    teachers={teachers.slice(0, limit)} queueReady={queueReady} queueError={queueError}
    onReview={setReviewId} onRetry={onRefreshQueue} />;

  return (
    <div className="space-y-4 text-slate-900 sm:space-y-6">
      <header data-guide-target="principal-welcome" className="overflow-hidden rounded-2xl border border-[#304860] bg-[#091a2c] text-white">
        <InabelHeaderStrip variant="royal" label="DepEd Davao Oriental" />
        <div className="relative space-y-6 p-4 sm:p-8">
          <div className="relative space-y-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
              <span className="font-semibold text-slate-300">Principal</span>
              <span className="break-words font-medium text-slate-200">{principalName}</span>
              {principalEmail && <span className="inline-flex min-w-0 items-center gap-1 break-all font-mono text-amber-300"><Mail size={14} className="shrink-0" aria-hidden="true" />{principalEmail}</span>}
            </div>
            <h1 className="flex items-start gap-2 font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
              <ShieldCheck className="mt-0.5 size-7 shrink-0 text-sky-400" aria-hidden="true" />
              <span>School Dashboard</span>
            </h1>
            <p className="break-words text-sm leading-relaxed text-slate-200">{schoolData.school}</p>
          </div>

          <div className="relative flex flex-wrap items-center gap-3">
            <AudioSettings />
            <button type="button" data-guide-target="principal-account-settings" onClick={() => navigate('credentials')} aria-pressed={section === 'credentials'}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              <KeyRound size={17} className="shrink-0" aria-hidden="true" /> Account Settings
            </button>
            <button type="button" onClick={onPreviewMap}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/30 bg-white/15 px-4 py-2 text-sm font-bold text-white hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              <Compass size={17} className="shrink-0 text-sky-200" aria-hidden="true" /> Preview Islands Map (Grades 7–10)
            </button>
          </div>
        </div>
      </header>

      <nav aria-label="Principal dashboard" className="grid grid-cols-2 gap-1.5 linocut-card rounded-3xl border-2 border-[#231F20] bg-white p-3 sm:grid-cols-3 lg:grid-cols-5">
        {sections.map(({ id, label, icon: Icon, ...entry }) => (
          <button key={id} ref={node => { tabRefs.current[id] = node; }} type="button" aria-current={section === id ? 'page' : undefined}
            data-guide-target={'target' in entry ? entry.target : undefined} onClick={() => navigate(id)}
            className={`${!showMoreSections && section !== id && (id === 'school-year' || id === 'reports') ? 'hidden sm:flex' : 'flex'} min-h-11 items-center justify-center gap-2 rounded-xl px-2 py-2 text-center text-sm font-bold focus-visible:outline-2 focus-visible:outline-sky-600 sm:px-3 ${section === id ? 'bg-[#16384e] text-white' : 'bg-slate-50 text-slate-800 hover:bg-slate-100'}`}>
            <Icon size={17} className="shrink-0" aria-hidden="true" />{label}
            {id === 'applications' && pendingCount !== null && pendingCount > 0 && <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-950" aria-label={`${pendingCount} pending`}>{pendingCount}</span>}
          </button>
        ))}
        <button type="button" aria-expanded={showMoreSections} onClick={() => setShowMoreSections(value => !value)}
          className="col-span-full min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-800 sm:hidden">
          {showMoreSections ? 'Fewer school tools' : 'More school tools'}
        </button>
      </nav>

      <div role="status" className={message ? 'rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-950' : 'sr-only'}>{message}</div>

      {section === 'overview' && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {([
              { label: 'Pending applications', value: pendingCount ?? '—', icon: ClipboardList, target: 'applications', accent: 'bg-amber-100 text-amber-950', weave: 'amber' },
              { label: 'Approved teachers', value: activeStaff.length, icon: Users, target: 'staff', accent: 'bg-emerald-100 text-emerald-950', weave: 'emerald' },
              { label: 'Confirmed classes', value: classOverview?.confirmed ?? '—', icon: School, target: 'staff', accent: 'bg-sky-100 text-sky-950', weave: 'royal' },
            ] as const).map(({ label, value, icon: Icon, target, accent, weave }) => (
              <button key={label} type="button" onClick={() => navigate(target)}
                className="linocut-card group overflow-hidden rounded-3xl border-2 border-[#231F20] bg-white text-left transition-colors hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600">
                <InabelHeaderStrip variant={weave} height={12} />
                <span className="flex min-h-20 items-center gap-3 p-4 sm:p-5">
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${accent}`}><Icon size={19} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-slate-700">{label}</span>
                  <span className="block font-mono text-3xl font-black tabular-nums text-slate-950">{value}</span></span>
                <ArrowRight size={16} className="shrink-0 text-sky-700" aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            {!!classOverview?.toConfirm && (
              <section className={card}>
                <h2 className="font-display text-xl font-bold">Teaching assignments to review</h2>
                <p className="mt-1 text-sm text-slate-600">{classOverview.toConfirm} approved teacher{classOverview.toConfirm === 1 ? '' : 's'} need a first assignment or roster confirmation.</p>
                <button type="button" className={`${action} mt-3`} onClick={() => navigate('staff')}>Open Teachers &amp; Classes</button>
              </section>
            )}
            <section className={`${card} space-y-4`} aria-labelledby="principal-overview-applications">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="principal-overview-applications" className="font-display text-xl font-bold">Pending teacher applications</h2>
                {teachers.length > 0 && !queueError && <button type="button" className={action} onClick={() => navigate('applications')}>View queue</button>}
              </div>
              {applications(3)}
            </section>
            <section className={`${card} space-y-4`} aria-labelledby="principal-recent-decisions">
              <h2 id="principal-recent-decisions" className="font-display text-xl font-bold">Recent decisions</h2>
              {recentDecisions.length ? (
                <ul className="divide-y divide-slate-200">
                  {recentDecisions.map(item => (
                    <li key={item.id} className="py-2 text-sm first:pt-0 last:pb-0">
                      <p className="break-words font-semibold">{item.teacher_name}</p>
                      <p className="text-slate-600">{item.action === 'teacher_approved' ? 'Approved' : 'Declined'} · {formatDate(item.occurred_at)}</p>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-slate-600">Teacher approvals and declines will appear here.</p>}
            </section>
          </div>
        </>
      )}

      {section === 'applications' && (
        <>
        <section className={`${card} space-y-4`} aria-labelledby="principal-all-applications">
          <div>
            <h2 id="principal-all-applications" className="font-display text-2xl font-bold">Teacher applications</h2>
            <p className="mt-1 text-sm text-slate-600">Review pending registrations for {schoolData.school}.</p>
          </div>
          {applications(teachers.length)}
        </section>
        <PrincipalRejectedTeacherQueue />
        <PrincipalTeacherHistory />
        </>
      )}
      {section === 'learners' && <StudentLifecycle />}
      {section === 'staff' && <PrincipalTeachingAssignments staff={schoolData.staff} onChanged={onDecisionSaved} />}
      {section === 'credentials' && <div className={card}>{accountSettings}</div>}
      {section === 'school-year' && <SchoolYearRollover onActivated={onDecisionSaved} />}
      {section === 'reports' && <PrincipalMonthlyReports accountId={accountId} schoolName={schoolData.school} />}
      <DashboardGuide accountId={accountId} role="principal" currentView="ADMIN" onNavigate={() => {}} onReturnHome={() => setSection('overview')} />

      {reviewing && (
        <ReviewTeacherDialog key={reviewing.id} teacher={reviewing} onClose={() => setReviewId(null)}
          onSaved={status => {
            setReviewId(null);
            setMessage(status);
            void onDecisionSaved();
          }} />
      )}
    </div>
  );
}
