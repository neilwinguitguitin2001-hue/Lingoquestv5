import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, ChartNoAxesColumn, ClipboardCheck, Download, FileText, Users } from 'lucide-react';
import { privateRequest } from '../services/privacyService';
import { reportCsv, reportHtml } from '../utils/monthlyReports';
import {
  activityLabels, displayMetric, manilaReportMonth, metricValue, principalReportDocument, principalReportNotes,
  reportMonthLabel, trendMetric, type PrincipalMonthlyReport, type PrincipalReportKind,
} from '../utils/principalMonthlyReport';
import { InabelHeaderStrip } from './InabelHeaderStrip';

type Filters = { period: string; grade: number | null; kind: PrincipalReportKind };

const frame = 'linocut-card rounded-3xl border-2 border-[#231F20] bg-white';
const panel = `${frame} p-4 sm:p-5`;
const field = 'mt-1.5 block min-h-11 w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-slate-900 focus-visible:outline-2 focus-visible:outline-sky-700';
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sky-800 px-4 py-2 text-sm font-bold text-white hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:opacity-50';
const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-sky-300 bg-white px-4 py-2 text-sm font-bold text-sky-950 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700';

function ReportBreakdown({ report }: { report: PrincipalMonthlyReport }) {
  const exportData = principalReportDocument(report);
  const trend = trendMetric(report.kind);
  const trendValues = report.trend.map(month => ({ period: month.period, value: metricValue(month, trend.key) }));
  const peak = Math.max(1, ...trendValues.map(point => typeof point.value === 'number' ? point.value : 0));
  const cards = [
    { key: 'learners', label: 'Learners with activity', icon: Users, accent: 'bg-emerald-100 text-emerald-950', weave: 'emerald' },
    { key: 'games', label: 'Completed quizzes', icon: ClipboardCheck, accent: 'bg-sky-100 text-sky-950', weave: 'royal' },
    { key: 'activities', label: 'Recorded activity completions', icon: ChartNoAxesColumn, accent: 'bg-indigo-100 text-indigo-950', weave: 'indigo' },
  ] as const;

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3" aria-label="Monthly totals">
        {cards.map(({ key, label, icon: Icon, accent, weave }) => (
          <div key={key} className={`${frame} overflow-hidden`}>
            <InabelHeaderStrip variant={weave} height={12} />
            <div className="flex items-start gap-3 p-4 sm:p-5">
            <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${accent}`}><Icon size={19} aria-hidden="true" /></span>
            <dl className="min-w-0 space-y-1">
              <dt className="text-sm font-semibold text-slate-700">{label}</dt>
              <dd className={typeof metricValue(report.summary, key) === 'number' ? 'font-mono text-3xl font-black tabular-nums text-slate-950' : 'text-sm font-bold text-slate-950'}>
                {displayMetric(metricValue(report.summary, key))}
              </dd>
              {key === 'learners' && <dd className="text-xs text-slate-600">From the selected activity type</dd>}
            </dl>
            </div>
          </div>
        ))}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className={`${panel} space-y-4`} aria-labelledby="principal-grade-report-title">
          <div>
            <h3 id="principal-grade-report-title" className="font-display text-xl font-bold">Participation by grade</h3>
            <p className="mt-1 text-sm text-slate-600">Learners with at least one matching completion, out of those enrolled.</p>
          </div>
          <ul className="space-y-3">
            {report.grades.map(row => (
              <li key={row.grade} className="space-y-1.5">
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-sm">
                  <span className="font-bold">Grade {row.grade}</span>
                  <span className="text-slate-700">
                    {row.learners !== null && row.enrolled !== null
                      ? `${displayMetric(row.learners)} of ${displayMetric(row.enrolled)} learners`
                      : metricValue(row, 'learners')}
                  </span>
                </div>
                {row.learners !== null && row.enrolled !== null && row.enrolled > 0 && (
                  <div className="h-2.5 overflow-hidden rounded-full bg-sky-100" aria-hidden="true">
                    <div className="h-full rounded-full bg-emerald-700" style={{ width: `${100 * row.learners / row.enrolled}%` }} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
        <section className={`${panel} space-y-4`} aria-labelledby="principal-trend-report-title">
          <div>
            <h3 id="principal-trend-report-title" className="font-display text-xl font-bold">Three-month trend</h3>
            <p className="mt-1 text-sm text-slate-600">{trend.label} in completed months through the selected period.</p>
          </div>
          {trendValues.length ? (
            <ul className="space-y-3">
              {trendValues.map(({ period, value }) => (
                <li key={period} className="space-y-1.5">
                  <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-sm">
                    <span className="font-semibold">{reportMonthLabel(period)}</span>
                    <span className="tabular-nums text-slate-700">{displayMetric(value)}</span>
                  </div>
                  {typeof value === 'number' && (
                    <div className="h-2.5 overflow-hidden rounded-full bg-sky-100" aria-hidden="true">
                      <div className="h-full rounded-full bg-sky-700" style={{ width: `${100 * value / peak}%` }} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-600">No completed months available.</p>}
        </section>
      </div>
      <section className={`${panel} space-y-3`} aria-labelledby="principal-report-table-title">
        <h3 id="principal-report-table-title" className="font-display text-xl font-bold">Grade breakdown</h3>
        <div aria-label="Grade breakdown table" tabIndex={0} role="region" className="overflow-x-auto rounded-xl border border-sky-200 focus-visible:outline-2 focus-visible:outline-sky-700">
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead className="bg-sky-50">
              <tr>{exportData.columns.map(column => <th key={column.key} scope="col" className="p-3">{column.label}</th>)}</tr>
            </thead>
            <tbody>
              {exportData.rows.map(row => (
                <tr key={String(row.grade)} className="border-t border-sky-100">
                  <th scope="row" className="whitespace-nowrap p-3 font-semibold">{String(row.grade)}</th>
                  {exportData.columns.slice(1).map(column => (
                    <td key={column.key} className="p-3 tabular-nums">{displayMetric(row[column.key] as string | number)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details className="rounded-xl bg-sky-50 px-3 py-2 text-sm text-sky-950">
          <summary className="cursor-pointer py-1 font-semibold">How this report is counted</summary>
          <ul className="list-disc space-y-1 pb-2 pl-5">{principalReportNotes.map(note => <li key={note}>{note}</li>)}</ul>
        </details>
      </section>
    </>
  );
}

export function PrincipalMonthlyReports({ accountId, schoolName }: { accountId: string; schoolName: string }) {
  const currentMonth = manilaReportMonth();
  const [filters, setFilters] = useState<Filters>({ period: currentMonth, grade: null, kind: 'all' });
  const [applied, setApplied] = useState(filters);
  const [report, setReport] = useState<PrincipalMonthlyReport | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    privateRequest<PrincipalMonthlyReport>({ action: 'principalReport', ...applied }, accountId).then(data => {
      if (!active) return;
      if (data.scope !== 'principal-school' || data.school_name !== schoolName || data.period !== applied.period ||
          data.grade !== applied.grade || data.kind !== applied.kind) throw new Error('Unexpected report filters');
      setReport(data);
    }).catch(() => {
      if (active) setError('This report could not be loaded. Check the filters and try again.');
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [accountId, applied, schoolName]);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setReport(null);
    setBusy(true);
    setApplied({ ...filters });
  }

  function exportCsv() {
    if (!report) return;
    const url = URL.createObjectURL(new Blob([reportCsv(principalReportDocument(report))], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `lingoquest-school-${report.period}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function printReport() {
    if (!report) return;
    const page = window.open('', '_blank');
    if (!page) {
      setError('Allow the report window to open, then try printing again.');
      return;
    }
    setError('');
    page.opener = null;
    page.document.write(reportHtml(principalReportDocument(report)));
    page.document.close();
    page.document.getElementById('print-report')?.addEventListener('click', () => page.print());
    page.focus();
    page.print();
  }

  return (
    <section className="space-y-4" aria-labelledby="principal-reports-heading">
      <div className="lq-woven-card lq-woven-pad-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-indigo-400/30 bg-gradient-to-r from-indigo-900 via-blue-900 to-[#0B1E36] p-4 text-white sm:p-6">
        <div className="flex min-w-0 items-start gap-3">
          <span className="rounded-xl border border-indigo-400/30 bg-indigo-500/20 p-2 text-indigo-200"><ChartNoAxesColumn size={22} aria-hidden="true" /></span>
          <div className="min-w-0">
            <h2 id="principal-reports-heading" className="font-display text-xl font-black sm:text-2xl">School Performance Analytics</h2>
            <p className="mt-1 break-words text-sm text-indigo-100">{schoolName} · Monthly activity across assigned classes</p>
          </div>
        </div>
      </div>
      <div className={`${frame} overflow-hidden`}>
        <InabelHeaderStrip variant="royal" height={12} />
        <div className="space-y-4 p-4 sm:p-5">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-bold"><CalendarDays size={20} className="shrink-0 text-sky-700" aria-hidden="true" /> Monthly reports</h3>
            <p className="mt-1 text-sm text-slate-600">Reporting dates use Philippine time.</p>
          </div>
          <form onSubmit={apply} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.35fr_auto]">
            <label className="min-w-0 text-sm font-semibold">Month
              <input type="month" className={field} min="2000-01" max={currentMonth} value={filters.period} required disabled={busy}
                onChange={event => setFilters({ ...filters, period: event.target.value })} />
            </label>
            <label className="min-w-0 text-sm font-semibold">Grade
              <select className={field} value={filters.grade ?? ''} disabled={busy}
                onChange={event => setFilters({ ...filters, grade: event.target.value ? Number(event.target.value) : null })}>
                <option value="">All grades</option>
                {[7, 8, 9, 10].map(grade => <option key={grade} value={grade}>Grade {grade}</option>)}
              </select>
            </label>
            <label className="min-w-0 text-sm font-semibold">Activity type
              <select className={field} value={filters.kind} disabled={busy}
                onChange={event => setFilters({ ...filters, kind: event.target.value as PrincipalReportKind })}>
                {Object.entries(activityLabels).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
              </select>
            </label>
            <button type="submit" className={`${primary} self-end`} disabled={busy}>{busy ? 'Loading…' : 'Apply filters'}</button>
          </form>
        </div>
      </div>

      {busy && <p role="status" className="text-sm text-slate-600">Loading the school report…</p>}
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">{error}</p>}
      {report && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3 px-1">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-xl font-bold">{reportMonthLabel(report.period)}</p>
                {report.in_progress && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-950">In progress</span>}
              </div>
              <p className="mt-1 text-sm text-slate-600">{report.grade ? `Grade ${report.grade}` : 'All grades'} · {activityLabels[report.kind]}</p>
              {report.enrollment_history_note && <p className="mt-2 max-w-xl text-sm text-slate-600">{report.enrollment_history_note}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={secondary} onClick={printReport}><FileText size={17} aria-hidden="true" /> Print / Save PDF</button>
              <button type="button" className={secondary} onClick={exportCsv}><Download size={17} aria-hidden="true" /> Export CSV</button>
            </div>
          </div>
          <ReportBreakdown report={report} />
        </>
      )}
    </section>
  );
}
