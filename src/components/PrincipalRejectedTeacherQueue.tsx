import { useEffect, useState } from 'react';
import { staffOperation } from '../services/staffOperations';

type RejectedTeacher = { id: string; name: string };

export function PrincipalRejectedTeacherQueue() {
  const [teachers, setTeachers] = useState<RejectedTeacher[]>();
  const [loadError, setLoadError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState<string>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    staffOperation<RejectedTeacher[]>('principal_rejected_teacher_queue')
      .then(result => { if (active) setTeachers(result); })
      .catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [revision]);

  async function dismiss(teacher: RejectedTeacher) {
    setBusy(teacher.id);
    setError('');
    setNotice('');
    try {
      await staffOperation('principal_dismiss_rejected_teacher', { p_target: teacher.id });
      setTeachers(current => current?.filter(item => item.id !== teacher.id));
      setNotice(`${teacher.name} was dismissed from the queue.`);
    } catch {
      setError('The application could not be dismissed. Reload the list and try again.');
    } finally {
      setBusy(undefined);
    }
  }

  return <section className="linocut-card space-y-4 rounded-3xl border-2 border-[#231F20] bg-white p-4 sm:p-6" aria-labelledby="principal-rejected-title">
    <div>
      <h2 id="principal-rejected-title" className="font-display text-xl font-bold">Rejected applications</h2>
      <p className="mt-1 text-sm text-slate-600">Dismiss reviewed applications from this queue. The rejection and its history are kept.</p>
    </div>
    {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
    {notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}
    {loadError ? <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-rose-800">
      Could not load rejected applications.
      <button type="button" className="min-h-11 rounded-xl border border-slate-300 px-3 font-semibold" onClick={() => { setLoadError(false); setRevision(value => value + 1); }}>Retry</button>
    </div> : !teachers ? <p role="status" className="text-sm text-slate-600">Loading rejected applications…</p>
      : teachers.length === 0 ? <p className="text-sm text-slate-600">No rejected applications to review.</p>
      : <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
        {teachers.map(teacher => <li key={teacher.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <span className="font-semibold">{teacher.name}</span>
          <button type="button" disabled={!!busy} onClick={() => void dismiss(teacher)}
            aria-label={`Dismiss ${teacher.name} from queue`}
            className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-sky-700 disabled:opacity-50">
            {busy === teacher.id ? 'Dismissing…' : 'Dismiss from queue'}
          </button>
        </li>)}
      </ul>}
  </section>;
}
