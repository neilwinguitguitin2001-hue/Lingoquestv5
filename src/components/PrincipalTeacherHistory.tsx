import { useEffect, useState, type FormEvent } from 'react';
import { History, Search } from 'lucide-react';
import { principalRpc } from '../services/principalSettingsService';

type Filters = { query: string; outcome: string; page: number };
type Decisions = {
  total: number;
  entries: { id: number; teacher_name: string; action: string; occurred_at: string; note: string | null }[];
};

const field = 'mt-1.5 block min-h-11 w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-slate-900';
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-sky-300 bg-white px-4 py-2 text-sm font-bold text-sky-950 hover:bg-sky-50 disabled:opacity-50';
const dateLabel = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' });

export function PrincipalTeacherHistory() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [outcome, setOutcome] = useState('all');
  const [filters, setFilters] = useState<Filters>({ query: '', outcome: 'all', page: 0 });
  const [data, setData] = useState<Decisions | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    let active = true;
    setData(null); setError('');
    principalRpc<Decisions>('principal_teacher_history', { p_query: filters.query, p_outcome: filters.outcome, p_page: filters.page })
      .then(result => { if (active) setData(result); })
      .catch(() => { if (active) setError('Application history could not be loaded. Try applying your filters again.'); });
    return () => { active = false; };
  }, [open, filters]);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFilters({ query: query.trim(), outcome, page: 0 });
  }

  return (
    <details className="rounded-2xl border border-sky-200 bg-white p-4 sm:p-5" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer py-1 font-display text-xl font-bold text-sky-950"><History size={20} className="mr-2 inline" aria-hidden="true" />Application history</summary>
      {open && <div className="mt-4 space-y-4">
        <form className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,10rem)_auto]" onSubmit={search}>
          <label className="min-w-0 text-sm font-semibold">Teacher name
            <input className={field} type="search" value={query} maxLength={120} onChange={event => setQuery(event.target.value)} />
          </label>
          <label className="text-sm font-semibold">Decision
            <select className={field} value={outcome} onChange={event => setOutcome(event.target.value)}>
              <option value="all">All decisions</option><option value="approved">Approved</option><option value="declined">Declined</option>
            </select>
          </label>
          <button type="submit" className={button}><Search aria-hidden="true" size={16} /> Search history</button>
        </form>
        {error ? <p role="alert" className="text-sm text-rose-800">{error}</p> :
          !data ? <p role="status" className="text-sm text-slate-600">Loading application history…</p> :
          !data.entries.length ? <p className="rounded-xl bg-sky-50 p-3 text-sm">No decisions match these filters.</p> :
          <>
            <ul className="divide-y divide-sky-100 rounded-xl border border-sky-200">
              {data.entries.map(row => <li key={row.id} className="space-y-1 p-3 text-sm">
                <p className="break-words font-bold">{row.teacher_name}</p>
                <p className="text-slate-600">{row.action === 'teacher_approved' ? 'Approved' : 'Declined'} · {dateLabel.format(new Date(row.occurred_at))}</p>
                {row.note && <p className="break-words">{row.note}</p>}
              </li>)}
            </ul>
            {data.total > 25 && <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={button} disabled={!filters.page} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Previous</button>
              <span className="text-sm">Page {filters.page + 1} of {Math.ceil(data.total / 25)}</span>
              <button type="button" className={button} disabled={(filters.page + 1) * 25 >= data.total} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next</button>
            </div>}
          </>}
      </div>}
    </details>
  );
}
