import { useEffect, useState, type FormEvent } from 'react';
import { staffOperation } from '../services/staffOperations';

type Request = { id: string; name: string; school: string; state: 'pending' | 'approved' | 'completed' | 'declined'; reason?: string; decision?: string };
type Queue = { canReview: boolean; canExecute: boolean; requests: Request[] };
type Decision = 'approve' | 'dismiss' | 'execute';

const labels = { approve: 'Record approval', dismiss: 'Dismiss request', execute: 'Permanently delete account' };
const statusLabels = { pending: 'Pending', approved: 'Approved', completed: 'Deleted', declined: 'Dismissed' };
const button = 'min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-sky-50 disabled:opacity-50';
const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';

export function DivisionStudentDeletion() {
  const [queue, setQueue] = useState<Queue>();
  const [selection, setSelection] = useState<{ request: Request; decision: Decision }>();
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const load = () => staffOperation<Queue>('division_student_deletion_requests');
  const report = (failure: unknown) => setError(failure instanceof Error ? failure.message : 'Could not load deletion requests.');

  useEffect(() => {
    let active = true;
    void load().then(result => { if (active) setQueue(result); }, failure => { if (active) report(failure); });
    return () => { active = false; };
  }, []);

  function select(request: Request, decision: Decision) {
    setSelection({ request, decision });
    setValue('');
    setError('');
    setNotice('');
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!selection || busy) return;
    const { request, decision } = selection;
    if (decision === 'execute' ? value.trim() !== request.name : value.trim().length < 5) return;
    setBusy(true);
    setError('');
    try {
      await staffOperation('division_decide_student_deletion', {
        p_case: request.id,
        p_action: decision,
        p_note: decision === 'execute' ? null : value,
        p_confirmation: decision === 'execute' ? value : null,
      });
      setSelection(undefined);
      setNotice(decision === 'execute' ? 'Account deleted.' : 'Decision saved.');
      setQueue(await load());
    } catch (failure) {
      report(failure);
    } finally {
      setBusy(false);
    }
  }

  return <section aria-label="Student deletion requests" className="space-y-4 p-4 sm:p-6">
      <p className="text-sm text-slate-600">Record the authorized privacy decision before deleting an account. Accounts with linked records require separate retention review.</p>
      {notice && <p role="status" className="text-emerald-800">{notice}</p>}
      {!selection && error && <p role="alert" className="text-rose-800">{error}</p>}
      {!queue && !error && <p role="status">Loading deletion requests…</p>}
      {queue?.requests.length === 0 && <p>No requests.</p>}
      <ul className="divide-y divide-slate-200">
        {queue?.requests.map(request => <li key={request.id} className="space-y-3 py-4">
          <div>
            <p className="font-semibold">{request.name}</p>
            <p className="text-sm text-slate-600">{statusLabels[request.state]} · {request.school}</p>
          </div>
          {request.reason && <p className="whitespace-pre-wrap break-words text-sm"><strong>Principal’s reason</strong><br />{request.reason}</p>}
          {request.state === 'pending' && !request.reason && queue.canReview &&
            <p className="text-sm text-slate-600">This earlier request has no reason. Ask the principal to resubmit it with a reason.</p>}
          {request.decision && <p className="whitespace-pre-wrap break-words text-sm"><strong>Review decision</strong><br />{request.decision}</p>}
          <div className="flex flex-wrap gap-2">
            {queue.canReview && request.state === 'pending' &&
              <button className={button} type="button" disabled={busy || !request.reason} onClick={() => select(request, 'approve')}>{labels.approve}</button>}
            {queue.canReview && (request.state === 'pending' || request.state === 'approved') &&
              <button className={button} type="button" disabled={busy} onClick={() => select(request, 'dismiss')}>{labels.dismiss}</button>}
            {queue.canExecute && request.state === 'approved' &&
              <button className={button + ' text-rose-800'} type="button" disabled={busy} onClick={() => select(request, 'execute')}>{labels.execute}</button>}
          </div>
          {selection?.request.id === request.id && <form onSubmit={save} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="font-semibold">{labels[selection.decision]} · {request.name}</h3>
            {selection.decision === 'execute' ? <>
              <p>This permanently removes the sign-in, profile and current enrollment. The system stops if linked records need review.</p>
              <label className="grid gap-1 text-sm font-semibold">Type the learner’s exact name
                <input autoFocus className={field} required value={value} onChange={event => setValue(event.target.value)} />
              </label>
            </> : <label className="grid gap-1 text-sm font-semibold">{selection.decision === 'approve' ? 'Approval reference and permitted scope' : 'Reason for dismissal'}
              <textarea autoFocus className={field} required minLength={5} maxLength={500} rows={3} value={value} onChange={event => setValue(event.target.value)} />
            </label>}
            {error && <p role="alert" className="text-rose-800">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <button className={button} disabled={busy || (selection.decision === 'execute' ? value.trim() !== request.name : value.trim().length < 5)}>{labels[selection.decision]}</button>
              <button className={button} type="button" disabled={busy} onClick={() => { setSelection(undefined); setError(''); }}>Cancel</button>
            </div>
          </form>}
        </li>)}
      </ul>
  </section>;
}
