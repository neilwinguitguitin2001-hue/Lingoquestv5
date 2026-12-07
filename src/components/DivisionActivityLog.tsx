import { useEffect, useState } from 'react';
import { staffOperation } from '../services/staffOperations';

type Entry = { id: number; action: string; note: string | null; occurred_at: string; school: string | null; actor: string | null };
const date = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' });
const day = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Manila' });
const field = 'mt-1 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3';

export function DivisionActivityLog() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [query, setQuery] = useState('');
  const [school, setSchool] = useState('');
  const [action, setAction] = useState('');
  const [since, setSince] = useState('');
  const [busy, setBusy] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    staffOperation<Entry[]>('division_activity_log').then(data => {
      if (active) { setEntries(data); setHasMore(data.length === 100); }
    }).catch(() => { if (active) setError('Could not load the activity log.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  async function loadOlder() {
    setBusy(true);
    setError('');
    try {
      const older = await staffOperation<Entry[]>('division_activity_log', { p_before: entries.at(-1)?.id ?? null });
      setEntries(previous => [...previous, ...older]);
      setHasMore(older.length === 100);
    } catch { setError('Could not load activity records. Try again.'); }
    finally { setBusy(false); }
  }

  const matches = entries.filter(entry => (!school || entry.school === school) && (!action || entry.action === action)
    && (!since || day.format(new Date(entry.occurred_at)) >= since)
    && [entry.actor, entry.school, entry.action.replaceAll('_',' '), entry.note].some(value => value?.toLowerCase().includes(query.trim().toLowerCase())));
  const schools = [...new Set(entries.flatMap(entry => entry.school ? [entry.school] : []))].sort();
  const actions = [...new Set(entries.map(entry => entry.action))].sort();
  return <section className="linocut-card space-y-4 rounded-2xl border-2 border-slate-800 bg-white p-4 sm:p-6">
    <h2 className="font-display text-2xl font-bold">Division activity log</h2>
    <p className="text-sm text-slate-600">Review saved school decisions, account actions, and support updates. Filters apply to the records loaded below.</p>
    <div className="grid gap-3 text-sm font-semibold sm:grid-cols-2 lg:grid-cols-4">
      <label>Search<input type="search" className={field} value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label>School<select className={field} value={school} onChange={event => setSchool(event.target.value)}>
        <option value="">All schools</option>{schools.map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label>Action<select className={field} value={action} onChange={event => setAction(event.target.value)}>
        <option value="">All actions</option>{actions.map(value => <option key={value} value={value}>{value.replaceAll('_',' ')}</option>)}
      </select></label>
      <label>From date<input type="date" className={field} value={since} onChange={event => setSince(event.target.value)} /></label>
    </div>
    {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
    {!busy && !error && !matches.length && <p className="text-sm text-slate-600">No activity matches these filters.</p>}
    <ul className="divide-y divide-slate-200">{matches.map(entry => <li className="py-3 text-sm" key={entry.id}>
      <p className="font-semibold"><span className="capitalize">{entry.action.replaceAll('_',' ')}</span>{entry.school && ` · ${entry.school}`}</p>
      <p className="text-slate-600">{entry.actor || 'System'} · {date.format(new Date(entry.occurred_at))}</p>
      {entry.note && <p className="break-words">{entry.note}</p>}
    </li>)}</ul>
    {busy && <p role="status" className="text-sm text-slate-600">Loading activity…</p>}
    {(hasMore || error) && <button type="button" className="min-h-11 rounded-lg border border-sky-300 px-3 text-sm font-bold text-sky-950" disabled={busy} onClick={() => void loadOlder()}>Load older records</button>}
  </section>;
}
