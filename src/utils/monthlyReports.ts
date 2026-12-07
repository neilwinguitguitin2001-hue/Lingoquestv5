type ReportColumn = { key: string; label: string };
type ReportTable = { columns: ReportColumn[]; rows: Record<string, unknown>[] };

export interface MonthlyReport extends ReportTable {
  scope: string;
  school_name?: string | null;
  period: string;
  kind: string;
  title?: string;
  period_status?: string;
  generated_at: string;
  timezone: string;
  grade: number | null;
  section: string | null;
  total: number;
  limited: boolean;
  notes: string[];
  summary?: { label: string; value: number | string }[];
  sections?: (ReportTable & { title: string })[];
}
export const philippineDate=(value:string)=>new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',year:'numeric',month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(value));
export function reportCell(key:string,value:unknown){if(value===null||value===undefined)return '—';if(key==='occurred_at')return philippineDate(String(value));return String(value);}
export function csvCell(value:unknown){const text=String(value??'');const safe=/^[\s]*[=+\-@\t\r]/.test(text)?`'${text}`:text;return `"${safe.replaceAll('"','""')}"`;}
function reportTableRows(table: ReportTable) {
 return [table.columns.map(column => column.label), ...table.rows.map(row => table.columns.map(column => reportCell(column.key, row[column.key])))];
}

export function reportCsv(report:MonthlyReport){
 const lines = [
   [report.title || 'LingoQuest monthly report', report.period],
   ['Report type', report.kind], ['Scope', report.scope],
   ...(report.period_status ? [['Month status', report.period_status]] : []),
   ...(report.school_name ? [['School',report.school_name]] : []),
   ['Grade', report.grade ?? 'All authorized grades'],
   ...(report.school_name ? [] : [['Section',report.section ?? 'All authorized sections']]),
   ['Generated (Philippine time)', philippineDate(report.generated_at)],
   ...(report.summary ? report.summary.map(metric => [metric.label, metric.value]) : [['Records',report.total]]),
   ...report.notes.map(note => ['Note',note]),
   [], ...reportTableRows(report),
   ...(report.sections ?? []).flatMap(section => [[], [section.title], ...reportTableRows(section)]),
 ];
 return '\uFEFF'+lines.map(row=>row.map(csvCell).join(',')).join('\r\n');
}
const escapeHtml=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
function reportTableHtml(table: ReportTable, emptyMessage: string) {
 if (!table.rows.length) return `<p>${escapeHtml(emptyMessage)}</p>`;
 return `<div class="table-wrap"><table><thead><tr>${table.columns.map(column => `<th scope="col">${escapeHtml(column.label)}</th>`).join('')}</tr></thead><tbody>${table.rows.map(row => `<tr>${table.columns.map(column => `<td>${escapeHtml(reportCell(column.key, row[column.key]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function reportHtml(report: MonthlyReport) {
 const periodDate = new Date(report.period.slice(0, 7) + '-01T00:00:00Z');
 const month = Number.isNaN(periodDate.getTime()) ? report.period : new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric', timeZone: 'UTC' })
   .format(periodDate);
 const title = report.title ?? (report.kind === 'games' ? 'Monthly game report' : 'Monthly activity report');
 const details = [
   ['Reporting period', month],
   ...(report.period_status ? [['Month status', report.period_status], ['Activity type', report.kind]] : []),
   ['Grade', report.grade ?? 'All authorized grades'],
   report.school_name ? ['School', report.school_name] : ['Section', report.section ?? 'All authorized sections'],
   ['Generated · Philippine time', philippineDate(report.generated_at)],
 ];
 return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>LingoQuest · ${escapeHtml(title)} · ${escapeHtml(report.period)}</title>
<style>
 @page { size:A4 landscape; margin:12mm }
 * { box-sizing:border-box }
 body { background:#f6f4ef; color:#142b43; font: 11pt/1.45 system-ui,sans-serif; margin:0 }
 main { max-width:1200px; margin:auto; padding:24px }
 .sheet { background:white; border:1px solid #c8d9e1; border-radius:14px; overflow:hidden }
 header { background:#0c2946; color:white; padding:18px 22px; border-top:7px solid #1b9c87; border-image:repeating-linear-gradient(120deg,#10aa87 0 8px,#4fc3f7 8px 13px,#0c2946 13px 17px) 1 }
 .brand { color:#a4efdb; font-weight:800; letter-spacing:.04em }
 h1 { font: bold 25pt/1.15 Georgia,serif; margin:6px 0 0 }
 .content { padding:18px 22px }
 dl { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px; margin:0 0 16px }
 dl div { background:#eef7fa; border-left:3px solid #1b9c87; padding:8px 10px; overflow-wrap:anywhere }
 dt { font-size:9pt; color:#36546d }
 dd { margin:2px 0 0; font-weight:700 }
 .summary { margin:0 0 8px; color:#075d53; font-weight:700 }
 .table-wrap { overflow-x:auto }
 h2 { margin: 16px 0 6px; font-size: 14pt }
 table { border-collapse:collapse; width:100%; font-size:9.5pt }
 th,td { border-bottom:1px solid #ccdce3; padding:7px 9px; text-align:left; vertical-align:top; overflow-wrap:anywhere }
 th { background:#133e5e; color:white }
 tbody tr:nth-child(even) { background:#f0f7f8 }
 thead { display:table-header-group }
 tr,header,dl { break-inside:avoid }
 ul,footer { font-size:9pt }
 ul { padding-left:20px }
 footer { margin-top:16px; padding-top:8px; border-top:1px solid #b8cfd8; color:#36546d }
 button { padding:11px 16px; background:#075d53; color:white; font:inherit; font-weight:700; border:0; border-radius:8px; cursor:pointer; margin-bottom:14px }
 @media (max-width:600px) { main { padding:12px } header,.content { padding:14px } }
 @media print {
   body { background:white; print-color-adjust:exact; -webkit-print-color-adjust:exact }
   main,.content { padding:0 }
   .sheet { border:0; border-radius:0; overflow:visible }
   header { margin-bottom:12px }
   .table-wrap { overflow:visible }
   button { display:none }
 }
</style></head><body><main>
<button id="print-report">Print / Save as PDF</button>
<article class="sheet">
<header><div class="brand">◆ LingoQuest</div><h1>${escapeHtml(title)}</h1></header>
<div class="content">
<dl>${details.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>
${report.summary ? `<dl class="summary">${report.summary.map(({label, value}) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl><h2>Grade breakdown</h2>` : `<p class="summary">${escapeHtml(report.total)} ${report.scope === 'aggregate' ? 'grade summaries' : 'matching records'}</p>`}
${reportTableHtml(report, 'No matching records for this period and authorized scope.')}
${(report.sections ?? []).map(section => `<section><h2>${escapeHtml(section.title)}</h2>${reportTableHtml(section, 'No completed months available.')}</section>`).join('')}
${report.notes.length ? `<ul>${report.notes.map(note => `<li>${escapeHtml(note)}</li>`).join('')}</ul>` : ''}
<footer>Confidential educational records. Share only with authorized recipients.</footer>
</div></article></main></body></html>`;
}
