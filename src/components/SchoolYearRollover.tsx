import { useEffect, useMemo, useState } from 'react';
import {
  activateSchoolYear, discardSchoolYearDraft, loadArchivedRoster, loadDivisionYears, loadSchoolYear, loadTeacherYear, saveSchoolYear, yearLabel,
  type ArchivedLearner, type SchoolYearData, type YearClass, type YearDraft, type YearLearner, type YearPlacement,
} from '../services/schoolYearService';
import { classGrades, classLabel } from './TeachingClassFields';

const field = 'min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-sky-600 disabled:opacity-60';
const button = 'min-h-11 rounded-xl border border-sky-300 bg-white px-4 text-sm font-bold text-sky-950 hover:bg-sky-50 disabled:opacity-50';
const primary = 'min-h-11 rounded-xl bg-sky-800 px-4 text-sm font-bold text-white hover:bg-sky-900 disabled:opacity-50';
const panel = 'space-y-4 rounded-2xl border-2 border-slate-800 bg-white p-4 sm:p-6';
const localDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const classKey = (item: YearClass) => JSON.stringify([item.teacherId, item.grade, item.section.trim().toLowerCase()]);

function propose(student: YearLearner, classes: YearClass[]): YearPlacement {
  const nextGrade = student.grade + 1;
  const gradeClasses = classes.filter(item => item.grade === nextGrade);
  const sameSection = gradeClasses.filter(item => student.section && item.section.toLowerCase() === student.section.toLowerCase());
  const match = gradeClasses.length === 1 ? gradeClasses[0] : sameSection.length === 1 ? sameSection[0] : undefined;
  return match ? { ...match, studentId: student.id, status: 'placed' } : { studentId: student.id, status: 'unplaced' };
}

export function SchoolYearRollover({ onActivated }: { onActivated: () => Promise<unknown> }) {
  const [data, setData] = useState<SchoolYearData>();
  const [draft, setDraft] = useState<YearDraft>();
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [query, setQuery] = useState('');
  const [onlyUnplaced, setOnlyUnplaced] = useState(false);
  const [page, setPage] = useState(0);
  const [loadAttempt, setLoadAttempt] = useState(0);

  function open(result: SchoolYearData) {
    setData(result);
    setConfirmDiscard(false);
    setDirty(false);
    setConfirm(false);
    if (!result.draft) {
      setDraft(undefined);
      return;
    }
    const saved = new Map(result.draft.placements.map(row => [row.studentId, row]));
    const placements = result.roster.map(row => saved.get(row.id) ?? { studentId: row.id, status: 'unplaced' as const });
    const changed = placements.length !== result.draft.placements.length || placements.some(row => !saved.has(row.studentId));
    setDraft({ ...result.draft, placements });
    setDirty(changed || result.draft_requires_review);
    if (result.draft_requires_review) setNotice('The live roster changed. Review the placements and save the draft again.');
  }

  useEffect(() => {
    let current = true;
    loadSchoolYear().then(result => { if (current) open(result); }).catch(failure => {
      if (current) setError(failure.message);
    });
    return () => { current = false; };
  }, [loadAttempt]);

  const roster = useMemo(() => new Map(data?.roster.map(item => [item.id, item])), [data]);
  const enrolled = draft?.placements.filter(item => item.status === 'placed') ?? [];
  const unplaced = draft?.placements.filter(item => item.status === 'unplaced').length ?? 0;
  const promotions = enrolled.filter(item => Number(item.grade) > Number(roster.get(item.studentId)?.grade)).length;
  const sameGrade = enrolled.filter(item => item.grade === roster.get(item.studentId)?.grade).length;
  const completions = draft?.placements.filter(item => item.status === 'complete').length ?? 0;
  const transfers = draft?.placements.filter(item => item.status === 'transfer').length ?? 0;
  const shown = draft?.placements.filter(item => {
    const learner = roster.get(item.studentId);
    return learner && (!onlyUnplaced || item.status === 'unplaced') && learner.name.toLowerCase().includes(query.toLowerCase().trim());
  }) ?? [];
  const pageSize = 20;

  function start() {
    if (!data) return;
    const start_year = Math.max(Number(localDate().slice(0, 4)) + 1, (data.history[0]?.year ?? 0) + 1);
    const classes = data.classes;
    setDraft({ start_year, effective_date: '', revision: 0, classes, placements: data.roster.map(row => propose(row, classes)) });
    setDirty(true);
    setNotice('');
  }

  function change(next: YearDraft) {
    setDraft(next);
    setDirty(true);
    setConfirm(false);
    setNotice('');
  }

  function changeClasses(classes: YearClass[]) {
    if (!draft) return;
    const keys = new Set(classes.map(classKey));
    const placements = draft.placements.map(row => row.status === 'placed' && !keys.has(classKey(row as YearClass))
      ? { studentId: row.studentId, status: 'unplaced' as const } : row);
    change({ ...draft, classes, placements });
  }

  async function save() {
    if (!draft || busy) return;
    setConfirmDiscard(false);
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const revision = await saveSchoolYear(draft);
      setDraft({ ...draft, revision });
      open(await loadSchoolYear());
      setDirty(false);
      setNotice('Draft saved. Teachers can review their proposed classes.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save the draft.');
    } finally { setBusy(false); }
  }

  async function discard() {
    const saved = data?.draft;
    if (!saved?.id || busy) return;
    setBusy(true);
    setError('');
    try {
      await discardSchoolYearDraft(saved.id, saved.revision);
      setDraft(undefined);
      setData(previous => previous ? { ...previous, draft: null, draft_requires_review: false } : previous);
      setConfirmDiscard(false);
      setDirty(false);
      setNotice(`Draft for ${yearLabel(saved.start_year)} discarded.`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not discard the draft.');
    } finally { setBusy(false); }
  }

  async function activate() {
    if (!draft || dirty || !confirm || busy) return;
    setBusy(true);
    setError('');
    try {
      await activateSchoolYear(draft.revision);
      setDraft(undefined);
      setConfirm(false);
      setNotice(`School year ${yearLabel(draft.start_year)} is active.`);
      open(await loadSchoolYear());
      await onActivated();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not refresh the school year.');
    } finally { setBusy(false); }
  }

  const canActivate = Boolean(draft?.revision && !dirty && draft.effective_date && draft.effective_date <= localDate() && !unplaced && !data?.pending);

  return (
    <section className={panel} aria-labelledby="school-year-title">
      <div>
        <h2 id="school-year-title" className="font-display text-2xl font-bold">School year rollover</h2>
        <p className="text-sm text-slate-600">Prepare the next roster, review each placement, and activate it on or after the effective date.</p>
      </div>
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
      {!data && (error ? <button type="button" className={button} onClick={() => { setError(''); setLoadAttempt(value => value + 1); }}>Retry</button>
        : <p role="status">Loading school year records…</p>)}
      {data && !draft && <button type="button" className={primary} onClick={start}>Prepare next school year</button>}
      {draft && data && (
        <div className="space-y-5">
          <fieldset disabled={busy} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-semibold">First year
                <input type="number" min="2000" max="2099" value={draft.start_year || ''} className={field}
                  onChange={event => change({ ...draft, start_year: Number(event.target.value) })} />
              </label>
              <label className="grid gap-1 text-sm font-semibold">Effective date
                <input type="date" value={draft.effective_date} className={field}
                  onChange={event => change({ ...draft, effective_date: event.target.value })} />
              </label>
            </div>
            <h3 className="font-display text-lg font-bold">Next year’s classes</h3>
            {draft.classes.map((item, index) => (
              <div key={index} className="grid items-end gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-[7rem_1fr_1fr_auto]">
                <label className="grid min-w-0 gap-1 text-sm">Grade
                  <select className={field} value={item.grade} onChange={event => changeClasses(draft.classes.map((row, i) => index === i ? { ...row, grade: Number(event.target.value) as YearClass['grade'] } : row))}>
                    {classGrades.map(grade => <option key={grade} value={grade}>Grade {grade}</option>)}
                  </select>
                </label>
                <label className="grid min-w-0 gap-1 text-sm">Section (optional)
                  <input className={field} maxLength={80} value={item.section}
                    onChange={event => changeClasses(draft.classes.map((row, i) => index === i ? { ...row, section: event.target.value } : row))} />
                </label>
                <label className="grid min-w-0 gap-1 text-sm">Teacher
                  <select className={field} value={item.teacherId}
                    onChange={event => changeClasses(draft.classes.map((row, i) => index === i ? { ...row, teacherId: event.target.value } : row))}>
                    <option value="">Choose a teacher</option>
                    {data.teachers.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
                  </select>
                </label>
                <button type="button" className={button} onClick={() => changeClasses(draft.classes.filter((_, i) => index !== i))}>Remove class</button>
              </div>
            ))}
            <button type="button" className={button} onClick={() => changeClasses([...draft.classes, { teacherId: '', grade: 7, section: '' }])}>Add class</button>
          </fieldset>

          <div className="space-y-3 border-t border-slate-200 pt-4">
            <h3 className="font-display text-lg font-bold">Review learner placements</h3>
            <p className="text-sm text-slate-600">A promotion is suggested when the next grade has one class, or when exactly one class matches the current section. Review students with multiple possible classes.</p>
            <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3 lg:grid-cols-5">
              {[['Promotions', promotions], ['Same grade', sameGrade], ['Grade 10 completers', completions], ['Transfers out', transfers], ['Unplaced', unplaced]].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-sky-50 p-3"><dt>{label}</dt><dd className="text-lg font-bold">{value}</dd></div>
              ))}
            </dl>
            <div className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 text-sm font-semibold">Find learner
                <input type="search" className={field} value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} />
              </label>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={onlyUnplaced} onChange={event => { setOnlyUnplaced(event.target.checked); setPage(0); }} /> Unplaced only
              </label>
              <button type="button" className={button} disabled={!unplaced || busy} onClick={() => change({ ...draft, placements: draft.placements.map(row => {
                const learner = roster.get(row.studentId);
                return row.status === 'unplaced' && learner ? propose(learner, draft.classes.filter(item => item.teacherId)) : row;
              }) })}>Suggest unplaced promotions</button>
            </div>
            <ul className="divide-y divide-slate-200">
              {shown.slice(page * pageSize, (page + 1) * pageSize).map(item => {
                const learner = roster.get(item.studentId)!;
                const selection = item.status === 'placed' ? classKey(item as YearClass) : item.status;
                return (
                  <li key={item.studentId} className="grid items-end gap-2 py-3 sm:grid-cols-2">
                    <div><p className="font-semibold">{learner.name}</p><p className="text-sm text-slate-600">Current · {classLabel(learner)}</p></div>
                    <label className="grid min-w-0 gap-1 text-sm">Next placement <span className="sr-only">for {learner.name}</span>
                      <select className={field} value={selection} disabled={busy} onChange={event => {
                        const value = event.target.value;
                        const target = draft.classes.find(row => classKey(row) === value);
                        const next: YearPlacement = target ? { ...target, studentId: item.studentId, status: 'placed' }
                          : { studentId: item.studentId, status: value as YearPlacement['status'] };
                        change({ ...draft, placements: draft.placements.map(row => row.studentId === item.studentId ? next : row) });
                      }}>
                        <option value="unplaced">Needs placement</option>
                        {draft.classes.filter(row => row.teacherId).map((row, index) =>
                          <option key={index} value={classKey(row)}>{classLabel(row)} · {data.teachers.find(teacher => teacher.id === row.teacherId)?.name}</option>)}
                        {learner.grade === 10 && <option value="complete">Complete Grade 10</option>}
                        <option value="transfer">Transfer out</option>
                      </select>
                    </label>
                  </li>
                );
              })}
            </ul>
            {!shown.length && <p className="text-sm text-slate-600">No learners match these filters.</p>}
            {shown.length > pageSize && <div className="flex items-center gap-3">
              <button type="button" className={button} disabled={page === 0} onClick={() => setPage(value => value - 1)}>Previous</button>
              <span className="text-sm">Page {page + 1} of {Math.ceil(shown.length / pageSize)}</span>
              <button type="button" className={button} disabled={(page + 1) * pageSize >= shown.length} onClick={() => setPage(value => value + 1)}>Next</button>
            </div>}
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4">
            {data.pending > 0 && <p className="text-sm text-amber-900">{data.pending} pending student applications need a decision before activation.</p>}
            {draft.effective_date && draft.effective_date > localDate() && <p className="text-sm text-slate-600">Activation opens on {draft.effective_date} in Philippine time.</p>}
            <button type="button" className={button} onClick={() => void save()} disabled={busy || !dirty || !draft.effective_date}>
              {busy ? 'Working…' : 'Save draft'}
            </button>
            <button type="button" className={`${button} ml-2`} disabled={busy || dirty}
              onClick={() => { setError(''); setLoadAttempt(value => value + 1); }}>Refresh roster</button>
            {data.draft?.id && (
              <div>
                <button type="button" className={button} disabled={busy} onClick={() => setConfirmDiscard(true)}>
                  Discard draft
                </button>
                {confirmDiscard && (
                  <div className="mt-3 space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-950">
                    <p>Discard the saved {yearLabel(data.draft.start_year)} draft with {data.draft.classes.length} proposed classes and {data.draft.placements.length} placements? This is permanent. The active roster and learner progress will be kept.</p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" autoFocus className={button} disabled={busy} onClick={() => setConfirmDiscard(false)}>Keep draft</button>
                      <button type="button" className="min-h-11 rounded-xl bg-rose-800 px-4 font-bold text-white disabled:opacity-50"
                        disabled={busy} onClick={() => void discard()}>Confirm discard</button>
                    </div>
                  </div>
                )}
              </div>
            )}
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={confirm} disabled={busy || !canActivate} onChange={event => setConfirm(event.target.checked)} />
              I reviewed the roster and want to activate these classes. Learners keep their accounts and progress.
            </label>
            <button type="button" className={primary} onClick={() => void activate()} disabled={busy || !canActivate || !confirm}>Activate school year</button>
          </div>
        </div>
      )}
      {Boolean(data?.history.length) && <div className="space-y-2 border-t border-slate-200 pt-4">
        <h3 className="font-display text-lg font-bold">Activated school years</h3>
        {data!.history.map(year => <details key={year.year} className="rounded-lg border border-slate-200 px-3 py-2">
          <summary className="cursor-pointer font-semibold">{yearLabel(year.year)} · {year.effective} · {year.placements} placements reviewed</summary>
          <ul className="mt-2 list-inside list-disc text-sm text-slate-700">
            {year.previousClasses?.map((item, index) => <li key={index}>Previous class · {classLabel(item)}{data!.teachers.find(teacher => teacher.id === item.teacherId)?.name ? ` · ${data!.teachers.find(teacher => teacher.id === item.teacherId)?.name}` : ''}</li>)}
          </ul>
          <ArchivedRoster year={year.year} />
        </details>)}
      </div>}
    </section>
  );
}

function ArchivedRoster({ year }: { year: number }) {
  const [rows, setRows] = useState<ArchivedLearner[]>();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(20);
  const visible = rows?.filter(row => row.name.toLowerCase().includes(query.trim().toLowerCase())) ?? [];
  async function toggle() {
    if (rows) { setShow(value => !value); return; }
    setBusy(true);
    setError('');
    try { setRows(await loadArchivedRoster(year)); setShow(true); }
    catch { setError('Could not load the archived roster.'); }
    finally { setBusy(false); }
  }
  return (
    <div className="mt-3 space-y-2">
      <button type="button" className={button} disabled={busy} aria-expanded={show} onClick={() => void toggle()}>
        {busy ? 'Loading…' : show ? 'Hide archived roster' : 'View roster before activation'}
      </button>
      {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
      {show && <div className="space-y-2">
        <label className="grid max-w-sm gap-1 text-sm font-semibold">Find learner
          <input type="search" className={field} value={query} onChange={event => { setQuery(event.target.value); setLimit(20); }} />
        </label>
        <ul className="divide-y divide-slate-100 text-sm">
          {visible.slice(0, limit).map((row, index) => <li key={`${row.id}:${index}`} className="py-2">
            <strong>{row.name}</strong> · {classLabel(row)}{row.teacher ? ` · ${row.teacher}` : ''}
          </li>)}
        </ul>
        {!visible.length && <p className="text-sm text-slate-600">No matching learner records.</p>}
        {visible.length > limit && <button type="button" className={button} onClick={() => setLimit(value => value + 20)}>Show more</button>}
      </div>}
    </div>
  );
}

export function DivisionSchoolYears({ schoolId }: { schoolId: string }) {
  const [years, setYears] = useState<Awaited<ReturnType<typeof loadDivisionYears>>>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    loadDivisionYears(schoolId).then(data => { if (active) setYears(data); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [schoolId]);
  return (
    <details className="rounded-xl border border-slate-200 bg-white p-3">
      <summary className="cursor-pointer font-semibold">School year status</summary>
      {failed ? <p role="alert" className="mt-2 text-sm">Could not load school year status.</p> : !years ? <p role="status" className="mt-2 text-sm">Loading…</p>
        : years.length ? <ul className="mt-2 divide-y divide-slate-100 text-sm">{years.map(year => <li key={year.year} className="py-2">
          <strong>{yearLabel(year.year)}</strong> · {year.activated ? 'Activated' : 'Draft'} · {year.classes} classes · {year.placements} placements · {year.effective}
        </li>)}</ul> : <p className="mt-2 text-sm text-slate-600">No school year plans yet.</p>}
    </details>
  );
}

export function TeacherSchoolYear({ accountId }: { accountId: string }) {
  const [year, setYear] = useState<Awaited<ReturnType<typeof loadTeacherYear>>>(null);
  useEffect(() => {
    let active = true;
    loadTeacherYear().then(data => { if (active) setYear(data); }).catch(() => {});
    return () => { active = false; };
  }, [accountId]);
  if (!year || year.activated || !year.classes.length) return null;
  return (
    <details className="rounded-xl border border-sky-200 bg-sky-50 p-3">
      <summary className="cursor-pointer font-bold">Proposed classes for {yearLabel(year.year)}</summary>
      <p className="mt-2 text-sm">Your principal’s draft takes effect after activation. Planned start {year.effective}.</p>
      <ul className="mt-2 space-y-2 text-sm">{year.classes.map(item => {
        const learners = year.learners.filter(row => row.grade === item.grade && row.section.trim().toLowerCase() === item.section.trim().toLowerCase());
        return <li key={classKey(item)}><details className="rounded-lg border border-sky-200 bg-white p-2">
          <summary className="cursor-pointer font-semibold">{classLabel(item)} · {learners.length} learners</summary>
          <ul className="mt-2 list-inside list-disc">{learners.map(row => <li key={row.id}>{row.name}</li>)}</ul>
        </details></li>;
      })}</ul>
    </details>
  );
}
