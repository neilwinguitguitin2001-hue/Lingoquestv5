import { useEffect, useRef, useState, type FormEvent } from 'react';
import { staffOperation } from '../services/staffOperations';
import { InabelHeaderStrip } from './InabelHeaderStrip';

type Learner = { id: string; name: string; grade: number; section: string; teacher: string; status: string };
type Placement = { teacher: string; name: string; grade: number; section: string };
type StudentCase = { id: string; name: string; school: string; destination?: string; kind: 'flag' | 'transfer' | 'deletion'; state: string; incoming: boolean; grade: number };
type Workspace = { students: Learner[]; classes: Placement[]; schools: string[]; cases: StudentCase[] };
type Action = 'place' | 'transfer' | 'close' | 'deletion' | 'accept' | 'dismiss';
type Selection = { action: Action; student?: Learner; request?: StudentCase };

const labels: Record<Action, string> = {
  place: 'Update enrollment', transfer: 'Request school transfer', close: 'Close access',
  deletion: 'Request deletion', accept: 'Confirm enrollment', dismiss: 'Dismiss request',
};
const caseLabels = { flag: 'Enrollment review', transfer: 'School transfer', deletion: 'Deletion review' };
const control = 'min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-sky-50 disabled:opacity-50';
const primary = 'min-h-11 rounded-lg bg-sky-800 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-900 disabled:opacity-50';
const message = (error: unknown) => error instanceof Error ? error.message : 'The learner service is unavailable.';

export function LearnerFlag({ id }: { id: string }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    try {
      await staffOperation('student_lifecycle_action', { p_action: 'flag', p_student: id });
      setStatus('Sent to your principal.');
    } catch (error) {
      setStatus(message(error));
    } finally {
      setBusy(false);
    }
  }
  return <div className="text-xs">
    <button type="button" className={control} disabled={busy || status === 'Sent to your principal.'} onClick={() => void submit()}>Request enrollment review</button>
    {status && <p role="status" className="mt-1">{status}</p>}
  </div>;
}

export function StudentLifecycle() {
  const [data, setData] = useState<Workspace>();
  const [search, setSearch] = useState('');
  const [selection, setSelection] = useState<Selection>();
  const [choice, setChoice] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const actionForm = useRef<HTMLFormElement>(null);
  useEffect(() => { actionForm.current?.focus(); }, [selection]);
  useEffect(() => {
    let active = true;
    staffOperation<Workspace>('student_lifecycle_workspace').then(
      result => { if (active) setData(result); },
      failure => { if (active) setError(message(failure)); },
    );
    return () => { active = false; };
  }, []);

  function select(next: Selection) {
    setSelection(next);
    setChoice('');
    setReason('');
    setError('');
    setNotice('');
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!selection || !data || busy) return;
    const { action, student, request } = selection;
    const placement = choice === '' ? undefined : data.classes[Number(choice)];
    const placing = action === 'place' || action === 'accept';
    if ((placing && !placement) || (action === 'transfer' && !choice) || (action === 'deletion' && reason.trim().length < 5)) return;
    setBusy(true);
    setError('');
    try {
      if (action === 'deletion') {
        await staffOperation('submit_student_deletion_request', { p_student: student?.id, p_reason: reason });
      } else await staffOperation('student_lifecycle_action', {
        p_action: action, p_student: student?.id ?? null, p_case: request?.id ?? null,
        p_destination: action === 'transfer' ? choice : null, p_teacher: placing ? placement?.teacher : null,
        p_grade: placing ? placement?.grade : null, p_section: placing ? placement?.section : null,
      });
      setSelection(undefined);
      setNotice('Learner action saved.');
      setData(await staffOperation<Workspace>('student_lifecycle_workspace'));
    } catch (failure) {
      setError(message(failure));
    } finally {
      setBusy(false);
    }
  }

  const learners = data?.students.filter(student => student.name.toLowerCase().includes(search.trim().toLowerCase())) ?? [];
  const cases = data?.cases ?? [];
  return <section className="overflow-hidden rounded-2xl border border-slate-300 bg-white">
    <InabelHeaderStrip variant="royal" label="School enrollment" />
    <div className="space-y-5 p-4 sm:p-6">
      <h2 className="font-display text-2xl font-bold">Learners</h2>
      {!data && !error && <p role="status">Loading learner records…</p>}
      {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}
      {selection && data && <form ref={actionForm} tabIndex={-1} onSubmit={save} className="space-y-3 rounded-xl border border-sky-200 bg-sky-50 p-4">
        <h3 className="font-bold">{labels[selection.action]} · {selection.student?.name ?? selection.request?.name}</h3>
        {selection.action === 'close' && <p>Sign-in will be suspended and the learner will be hidden from rankings. Their learning records will be kept.</p>}
        {selection.action === 'deletion' && <label className="grid gap-1 text-sm font-semibold">
          Reason for requesting deletion
          <textarea required minLength={5} maxLength={500} rows={3} className={control}
            value={reason} onChange={event => setReason(event.target.value)} />
          <span className="font-normal text-slate-600">Authorized division reviewers can see this reason. Include only details they need to review the request.</span>
        </label>}
        {selection.action === 'accept' && <p>Confirm the learner’s enrollment before choosing a receiving class. The existing account and progress will carry forward.</p>}
        {selection.action === 'transfer' && <label className="grid gap-1 text-sm font-semibold">Receiving school
          <select required className={control} value={choice} onChange={event => setChoice(event.target.value)}>
            <option value="">Select a school</option>
            {data.schools.map(school => <option key={school}>{school}</option>)}
          </select>
        </label>}
        {(selection.action === 'place' || selection.action === 'accept') && <label className="grid gap-1 text-sm font-semibold">Teacher and class
          <select required className={control} value={choice} onChange={event => setChoice(event.target.value)}>
            <option value="">Select a class</option>
            {data.classes.map((item, index) => (selection.action !== 'accept' || item.grade === selection.request?.grade) &&
              <option key={index} value={index}>Grade {item.grade}{item.section && ` · ${item.section}`} · {item.name}</option>)}
          </select>
        </label>}
        <div className="flex flex-wrap gap-2">
          <button className={primary} disabled={busy || (selection.action === 'deletion' && reason.trim().length < 5)}>{labels[selection.action]}</button>
          <button type="button" className={control} disabled={busy} onClick={() => setSelection(undefined)}>Cancel</button>
        </div>
      </form>}
      {data && <>
        <label className="grid max-w-sm gap-1 text-sm font-semibold">Find a learner
          <input className={control} value={search} onChange={event => setSearch(event.target.value)} type="search" />
        </label>
        <ul className="divide-y divide-slate-200">
          {learners.map(student => <li key={student.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><p className="font-semibold">{student.name}</p><p className="text-sm text-slate-600">Grade {student.grade}{student.section && ` · ${student.section}`}{student.status === 'suspended' && ' · Access suspended'}</p></div>
            <div className="flex flex-wrap gap-2">
              {(student.status === 'approved' ? ['place', 'transfer', 'close', 'deletion'] as const : ['deletion'] as const).map(action =>
                <button key={action} type="button" className={control} disabled={busy} onClick={() => select({ action, student })}>{labels[action]}</button>)}
            </div>
          </li>)}
        </ul>
        {!learners.length && <p>No learners found.</p>}
        <h3 className="font-display text-lg font-bold">Enrollment and account requests</h3>
      </>}
      {data && <ul className="divide-y divide-slate-200">
        {cases.map(request => <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div><p className="font-semibold">{request.name}</p><p className="text-sm text-slate-600">
            {caseLabels[request.kind]} · {request.state} · {request.school}{request.destination && ` → ${request.destination}`}
          </p></div>
          {request.state === 'pending' && request.kind !== 'deletion' && <div className="flex flex-wrap gap-2">
            {request.incoming && <button type="button" className={control} disabled={busy} onClick={() => select({ action: 'accept', request })}>{labels.accept}</button>}
            <button type="button" className={control} disabled={busy} onClick={() => select({ action: 'dismiss', request })}>{labels.dismiss}</button>
          </div>}
        </li>)}
      </ul>}
      {data && cases.length === 0 && <p>No requests.</p>}
    </div>
  </section>;
}
