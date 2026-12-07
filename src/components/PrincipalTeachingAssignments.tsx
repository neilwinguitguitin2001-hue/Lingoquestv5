import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  loadSchoolTeachingAssignments, saveTeachingAssignments, transferTeachingClass,
  type GradeSection, type TeachingAssignments, type TeachingClass,
} from '../services/registrationService';
import { classLabel, TeachingClassFields } from './TeachingClassFields';

type SchoolTeacher = {
  id: string;
  name: string;
  email: string;
  status: string;
  classes: { grade: number | null; section: string; learners: number }[];
};

const button = 'min-h-11 rounded-xl border border-sky-300 bg-white px-3 text-sm font-semibold text-sky-950 hover:bg-sky-50 disabled:opacity-50';

export function PrincipalTeachingAssignments({ staff, onChanged }: {
  staff: SchoolTeacher[];
  onChanged: () => Promise<unknown>;
}) {
  const [data, setData] = useState<Record<string, TeachingAssignments> | null>(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [editing, setEditing] = useState<SchoolTeacher | null>(null);
  const [classes, setClasses] = useState<GradeSection[]>([]);
  const [locked, setLocked] = useState<GradeSection[]>([]);
  const [moving, setMoving] = useState<TeachingClass | null>(null);
  const [destination, setDestination] = useState('');
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();

  useEffect(() => {
    let active = true;
    loadSchoolTeachingAssignments().then(
      result => { if (active) setData(result); },
      failure => { if (active) setError(failure.message); },
    );
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    if (editing) dialog.current?.showModal();
  }, [editing]);

  function edit(teacher: SchoolTeacher) {
    const settings = data?.[teacher.id];
    if (!settings) return;
    const rows = settings.configured ? settings.classes : settings.suggested;
    setClasses(rows);
    setLocked(rows.filter(item => item.learners > 0));
    setError('');
    setEditing(teacher);
  }

  function close() {
    if (busy) return;
    setEditing(null);
    setMoving(null);
    setDestination('');
    setError('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!editing || busy) return;
    setBusy(true);
    setError('');
    try {
      if (moving) await transferTeachingClass(moving.id, destination, moving.learners);
      else await saveTeachingAssignments(editing.id, classes);
      close();
      setData(null);
      setRefresh(value => value + 1);
      void onChanged();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save teaching assignments.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="linocut-card space-y-4 rounded-3xl border-2 border-[#231F20] bg-white p-4 sm:p-6">
      <div>
        <h2 className="font-display text-2xl font-bold">School teachers and classes</h2>
        <p className="mt-1 text-sm text-slate-600">Assign grades before enrollment opens. Section names are optional. Class counts include pending applications.</p>
      </div>
      {!data && !error && <p role="status">Loading teaching assignments…</p>}
      {!editing && error && <p role="alert" className="text-sm text-rose-800">{error} <button className={button} onClick={() => { setError(''); setRefresh(value => value + 1); }}>Retry</button></p>}
      {!staff.length && <p className="text-sm text-slate-600">No approved teachers yet.</p>}
      <ul className="grid gap-3 lg:grid-cols-2">
        {staff.map(teacher => {
          const settings = data?.[teacher.id];
          const classesToShow = settings ? (settings.configured ? settings.classes : settings.suggested) : teacher.classes;
          return (
            <li key={teacher.id} className="min-w-0 space-y-3 rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0"><p className="font-bold">{teacher.name}</p><p className="break-words text-sm text-slate-600">{teacher.email}</p></div>
                <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-950">
                  {teacher.status !== 'approved' ? 'Suspended' : !settings ? 'Approved' : !settings.configured ? 'Assignments to confirm' : settings.classes.length ? 'Assigned' : 'Awaiting assignment'}
                </span>
              </div>
              {classesToShow.length > 0 && <ul className="divide-y divide-slate-200 rounded-lg bg-slate-50 px-3">
                {classesToShow.map(item => <li key={`${item.grade}:${item.section}`} className="flex justify-between gap-2 py-2 text-sm">
                  <span>{item.grade ? `Grade ${item.grade}` : 'Grade unavailable'} · {item.section || 'No section'}</span>
                  <span className="shrink-0">{item.learners} {settings ? 'students / applications' : 'enrolled'}</span>
                </li>)}
              </ul>}
              {settings && <button className={button} onClick={() => edit(teacher)}>{settings.configured ? 'Edit teaching assignments' : 'Confirm teaching assignments'}<span className="sr-only"> for {teacher.name}</span></button>}
            </li>
          );
        })}
      </ul>
      {editing && <dialog ref={dialog} aria-labelledby={title} onCancel={event => { event.preventDefault(); close(); }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border-2 border-slate-800 bg-white p-5 text-slate-950 shadow-xl backdrop:bg-slate-950/55 sm:p-6">
        <form onSubmit={submit} className="space-y-4">
          <h3 id={title} className="font-display text-xl font-bold">{moving ? 'Transfer class' : 'Teaching assignments'} · {editing.name}</h3>
          {moving ? <>
            <p className="text-sm">{classLabel(moving)} has {moving.learners} students or pending applications. Their records and progress will follow the class.</p>
            <label className="block text-sm font-semibold">Receiving teacher
              <select required value={destination} onChange={event => setDestination(event.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3">
                <option value="">Choose a teacher</option>
                {staff.filter(teacher => teacher.id !== editing.id && data?.[teacher.id]?.configured)
                  .map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
              </select>
            </label>
          </> : <>
            <TeachingClassFields classes={classes} onChange={setClasses} disabled={busy} locked={locked} />
            {data?.[editing.id]?.classes.some(item => item.learners > 0) && (
              <div className="flex flex-wrap gap-2">{data[editing.id].classes.filter(item => item.learners > 0).map(item =>
                <button className={button} key={item.id} type="button" onClick={() => setMoving(item)}>Transfer {classLabel(item)}</button>)}</div>
            )}
          </>}
          {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button className={button} type="button" onClick={close} disabled={busy}>Cancel</button>
            <button className="min-h-11 rounded-xl bg-sky-800 px-4 text-sm font-bold text-white disabled:opacity-50" disabled={busy}>
              {busy ? 'Saving…' : moving ? 'Confirm transfer' : 'Save assignments'}
            </button>
          </div>
        </form>
      </dialog>}
    </section>
  );
}
