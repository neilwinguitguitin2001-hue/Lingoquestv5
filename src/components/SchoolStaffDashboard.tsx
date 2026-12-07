import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import type { AdminAccount, TeacherAccount } from '../types/lingoquest';
import { InabelHeaderStrip } from './InabelHeaderStrip';
import { DivisionSchoolYears } from './SchoolYearRollover';
import { DivisionPrincipalCorrections } from './DivisionPrincipalCorrections';
import { PrincipalDashboard, type PrincipalSchoolData } from './PrincipalDashboard';

type School = { id: string; name: string; approved: boolean; principalId: string | null; principalName: string | null };
type Application = { id: string; name: string; school: string; employeeId: string; email: string; confirmed: boolean };
type Audit = { id: number; action: string; school: string | null; note: string | null; occurred_at: string; actor: string | null };
type Dashboard =
  | { role: 'division'; schools: School[]; applications: Application[]; audit: Audit[] }
  | PrincipalSchoolData
  | { role: 'unassigned' };
type Decision = { title: string; save: (note: string) => Promise<void> };

const actionClass = 'min-h-11 rounded-lg border border-sky-300 bg-white px-4 py-2 text-sm font-bold text-sky-900 hover:bg-sky-50 disabled:opacity-50';
const primaryClass = 'min-h-11 rounded-lg bg-sky-800 px-4 py-2 text-sm font-bold text-white hover:bg-sky-900 disabled:opacity-50';

async function schoolRequest<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('School access is unavailable.');
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

function SchoolPanel({ label, target, children }: { label: string; target?: string; children: ReactNode }) {
  return (
    <section data-guide-target={target} className="linocut-card overflow-hidden rounded-2xl border-2 border-[#231F20] bg-white">
      <InabelHeaderStrip variant="royal" label={label} />
      <div className="space-y-4 p-4 sm:p-6">{children}</div>
    </section>
  );
}

export function PrincipalApplicationStatus({ account, onRefresh, onSignOut }: {
  account: AdminAccount;
  onRefresh: () => Promise<unknown>;
  onSignOut: () => void;
}) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto w-full max-w-2xl p-4 sm:p-8">
      <SchoolPanel label="School principal registration">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {account.status === 'rejected' ? 'Principal application declined' : 'Waiting for division approval'}
        </h1>
        {account.assignedSchool && <p className="font-semibold text-sky-900">{account.assignedSchool}</p>}
        <p className="text-sm leading-relaxed text-slate-600">The division reviews school participation and verifies principal assignments. You can check your status here.</p>
        {account.reviewNote && <p className="rounded-lg bg-sky-50 p-3 text-sm">{account.reviewNote}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primaryClass} disabled={busy} onClick={async () => {
            setBusy(true);
            try { await onRefresh(); setMessage('Application status refreshed.'); }
            catch { setMessage('Could not check your status. Try again.'); }
            finally { setBusy(false); }
          }}>{busy ? 'Checking…' : 'Check status'}</button>
          <button type="button" onClick={onSignOut} className={actionClass}>Sign out</button>
        </div>
        {message && <p className="text-sm" role="status">{message}</p>}
      </SchoolPanel>
    </div>
  );
}

export function SchoolStaffDashboard({ account, pendingTeachers, refreshQueue, queueError, queueReady, onPreviewMap, accountSettings, settingsRequest, renderDivisionTools }: {
  account: AdminAccount;
  pendingTeachers: TeacherAccount[];
  refreshQueue: () => Promise<unknown>;
  queueError: string;
  queueReady: boolean;
  onPreviewMap: () => void;
  accountSettings: ReactNode;
  settingsRequest: { help: boolean } | null;
  renderDivisionTools?: (schoolManagement: ReactNode) => ReactNode;
}) {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [schoolId, setSchoolId] = useState('');
  const [divisionSection, setDivisionSection] = useState<'schools' | 'applications' | 'history' | 'requests'>('schools');
  const [decision, setDecision] = useState<Decision | null>(null);
  const [note, setNote] = useState('');
  const [decisionError, setDecisionError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    schoolRequest<Dashboard>('school_governance_dashboard').then(data => {
      if (!active) return;
      setDashboard(data);
      setLoadError('');
      if (data.role === 'division') {
        setSchoolId(current => data.schools.some(school => school.id === current)
          ? current : data.schools.find(school => school.approved)?.id ?? data.schools[0]?.id ?? '');
      }
    }).catch(() => {
      if (!active) return;
      setDashboard(null);
      setLoadError('School governance could not be loaded. Check that this environment has the school access update.');
    });
    return () => { active = false; };
  }, [account.id, revision]);

  const refresh = useCallback(() => {
    setDashboard(null);
    setLoadError('');
    setRevision(value => value + 1);
  }, []);

  function prepare(next: Decision) {
    setNote('');
    setDecisionError('');
    setMessage('');
    setDecision(next);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!decision || busy || note.trim().length < 3) return;
    setBusy(true);
    setDecisionError('');
    try {
      await decision.save(note.trim());
    } catch (error) {
      setDecisionError(error instanceof Error ? error.message : 'The decision could not be saved.');
      setBusy(false);
      return;
    }
    setDecision(null);
    setMessage('Decision saved.');
    refresh();
    try { await refreshQueue(); }
    catch { setMessage('Decision saved. The application queue could not refresh.'); }
    finally { setBusy(false); }
  }

  const selected = dashboard?.role === 'division' ? dashboard.schools.find(school => school.id === schoolId) : undefined;
  const decisionForm = decision && (
    <form className="space-y-3 rounded-xl border border-sky-300 bg-sky-50 p-4" onSubmit={save}>
      <h2 className="font-bold text-sky-950">{decision.title}</h2>
      <label className="block text-sm font-semibold">Decision reason
        <textarea autoFocus value={note} onChange={event => setNote(event.target.value)} minLength={3} maxLength={500}
          required disabled={busy} className="mt-1 block min-h-24 w-full rounded-lg border border-sky-300 bg-white p-3 font-normal" />
      </label>
      {decisionError && <p role="alert" className="text-sm text-red-800">{decisionError}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={primaryClass} disabled={busy || note.trim().length < 3}>{busy ? 'Saving…' : 'Save decision'}</button>
        <button type="button" className={actionClass} disabled={busy} onClick={() => setDecision(null)}>Cancel</button>
      </div>
    </form>
  );

  const loadingPanel = loadError
    ? <SchoolPanel label="School access"><p role="alert">{loadError}</p><button type="button" className={actionClass} onClick={refresh}>Try again</button></SchoolPanel>
    : <p role="status" className="text-sm text-slate-600">Loading school dashboard…</p>;

  if (account.adminScope === 'division' && renderDivisionTools) {
    const tabs = [
      { id: 'schools', label: 'School participation' },
      { id: 'applications', label: 'Principal applications' },
      { id: 'requests', label: 'Principal account requests' },
      { id: 'history', label: 'Decision history' },
    ] as const;
    return renderDivisionTools(dashboard?.role === 'division' ? (
      <SchoolPanel label="Division administration">
        <h2 className="font-display text-2xl font-bold text-slate-900">Schools &amp; Principals</h2>
        <nav aria-label="Schools and principals" className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {tabs.map(tab => (
            <button key={tab.id} type="button" aria-pressed={divisionSection === tab.id} disabled={busy}
              onClick={() => { setDivisionSection(tab.id); setDecision(null); }}
              className={divisionSection === tab.id ? primaryClass : actionClass}>
              {tab.label}
              {tab.id === 'applications' && dashboard.applications.length > 0 && ` (${dashboard.applications.length})`}
            </button>
          ))}
        </nav>
        {message && <p role="status" className="text-sm text-emerald-900">{message}</p>}
        {divisionSection === 'schools' && <>
          <p className="text-sm text-slate-600">Approve or pause a school’s participation in LingoQuest and see who manages the school.</p>
          <label className="block max-w-xl text-sm font-semibold">School
            <select className="mt-1 block min-h-11 w-full rounded-lg border border-sky-300 bg-white px-3"
              value={schoolId} onChange={event => { setSchoolId(event.target.value); setDecision(null); }}
              disabled={busy}>
              {dashboard.schools.map(school => <option key={school.id} value={school.id}>{school.name}{school.approved ? (school.principalId ? ' · Approved' : ' · Needs a principal') : ''}</option>)}
            </select>
          </label>
          {selected && <div className="space-y-3 rounded-xl border border-sky-200 bg-sky-50 p-4">
            <h2 className="font-bold">{selected.name}</h2>
            <p className="text-sm">{selected.approved ? 'Participation approved' : 'Participation inactive'} · {selected.principalName ?? 'No principal assigned'}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={actionClass} disabled={busy} onClick={() => prepare({
                title: selected.approved ? 'Pause school participation' : 'Approve school participation',
                save: reason => schoolRequest<void>('school_set_participation', { p_school: selected.id, p_approved: !selected.approved, p_note: reason }),
              })}>{selected.approved ? 'Pause participation' : 'Approve participation'}</button>
              {selected.principalId && <button type="button" className={actionClass} disabled={busy} onClick={() => prepare({
                title: `Remove principal assignment for ${selected.principalName}`,
                save: reason => schoolRequest<void>('school_remove_principal', { p_school: selected.id, p_principal: selected.principalId, p_note: reason }),
              })}>Remove principal assignment</button>}
            </div>
            <DivisionSchoolYears key={selected.id} schoolId={selected.id} />
          </div>}
          {decisionForm}
        </>}
        {divisionSection === 'applications' && <>
          <p className="text-sm text-slate-600">Review principal applications and appoint an eligible principal to manage teacher approvals for the school.</p>
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
            {dashboard.applications.length === 0 && <p className="p-4 text-sm text-slate-600">No pending principal applications.</p>}
            {dashboard.applications.map(application => {
              const school = dashboard.schools.find(entry => entry.name === application.school);
              const blocked = !application.confirmed ? 'Email verification pending'
                : !school?.approved ? 'School participation pending' : school.principalId ? 'Principal already assigned' : '';
              return <div key={application.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0 break-words">
                  <p className="font-bold">{application.name} · {application.school}</p>
                  <p className="text-sm text-slate-600">{application.email} · Employee ID {application.employeeId}</p>
                  {blocked && <p className="text-sm text-amber-900">{blocked}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {[true, false].map(approve => <button type="button" key={String(approve)}
                    className={approve ? primaryClass : actionClass} disabled={busy || (approve && Boolean(blocked))}
                    onClick={() => prepare({
                      title: `${approve ? 'Appoint' : 'Decline'} ${application.name}`,
                      save: reason => schoolRequest<void>('school_review_principal', { p_applicant: application.id, p_approve: approve, p_note: reason }),
                    })}>{approve ? 'Appoint principal' : 'Decline'}</button>)}
                </div>
              </div>;
            })}
          </div>
          {decisionForm}
        </>}
        {divisionSection === 'requests' && <DivisionPrincipalCorrections />}
        {divisionSection === 'history' && <>
          <p className="text-sm text-slate-600">Review decisions about school participation, principal appointments, and teacher approvals, including who acted and when.</p>
          {dashboard.audit.length ? <ul className="space-y-3">{dashboard.audit.map(entry => (
            <li key={entry.id} className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="font-semibold"><span className="capitalize">{entry.action.replaceAll('_', ' ')}</span>{entry.school && ` · ${entry.school}`}</p>
              <p className="text-slate-600">{entry.actor} · {new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' }).format(new Date(entry.occurred_at))}</p>
              {entry.note && <p className="break-words">{entry.note}</p>}
            </li>
          ))}</ul> : <p className="text-sm text-slate-600">No decisions recorded yet.</p>}
        </>}
        {queueError && <p role="alert" className="text-sm text-red-800">{queueError}</p>}
      </SchoolPanel>
    ) : dashboard ? <p role="alert" className="text-sm text-rose-900">Division school tools are unavailable for this account.</p> : loadingPanel);
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {!dashboard && loadingPanel}
      {dashboard?.role === 'unassigned' && (
        <SchoolPanel label="School principal dashboard">
          <h1 className="font-display text-2xl font-bold">School access unavailable</h1>
          <p>Ask the division administrator to check your school assignment and participation status.</p>
          <button type="button" className={actionClass} onClick={refresh}>Check access</button>
        </SchoolPanel>
      )}
      {dashboard?.role === 'principal' && (
        <PrincipalDashboard
          accountId={account.id}
          principalName={account.name}
          principalEmail={account.email}
          onPreviewMap={onPreviewMap}
          accountSettings={accountSettings}
          settingsRequest={settingsRequest}
          schoolData={dashboard}
          pendingTeachers={pendingTeachers}
          queueError={queueError}
          queueReady={queueReady}
          onRefreshQueue={refreshQueue}
          onDecisionSaved={() => {
            setRevision(value => value + 1);
            return refreshQueue();
          }}
        />
      )}
    </div>
  );
}
