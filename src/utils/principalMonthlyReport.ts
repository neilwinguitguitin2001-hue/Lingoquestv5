import type { MonthlyReport } from './monthlyReports';

export type PrincipalReportKind = 'all' | 'games' | 'activities';
export type PrincipalReportMetrics = {
  state: 'available' | 'withheld' | 'no_data';
  enrolled: number | null;
  learners: number | null;
  games: number | null;
  activities: number | null;
};
export type PrincipalMonthlyReport = {
  scope: 'principal-school';
  enrollment_history_note?: string;
  school_name: string;
  period: string;
  kind: PrincipalReportKind;
  grade: number | null;
  in_progress: boolean;
  generated_at: string;
  summary: PrincipalReportMetrics;
  grades: (PrincipalReportMetrics & { grade: number })[];
  trend: (PrincipalReportMetrics & { period: string })[];
};

export const activityLabels: Record<PrincipalReportKind, string> = {
  all: 'All activity',
  games: 'Completed quizzes',
  activities: 'Recorded activity completions',
};

export const principalReportNotes = [
  'The activity filter applies to learner participation and the trend. Both completion totals are shown for reference.',
  'Learners are counted once in a period. Recorded activity completions count a learner’s first completion of each recorded activity and can overlap with completed quizzes.',
  'Small enrollments and activity groups are withheld. Totals are also withheld when they would reveal a hidden grade figure.',
  'Dates use Philippine time. Your current account permissions control which school reports you can open.',
];

const periodFormat = new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const countFormat = new Intl.NumberFormat('en-PH');

export function reportMonthLabel(period: string) {
  return periodFormat.format(new Date(period + '-01T00:00:00Z'));
}

export function manilaReportMonth(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit' }).formatToParts(now);
  return `${parts.find(part => part.type === 'year')?.value}-${parts.find(part => part.type === 'month')?.value}`;
}

export function metricValue(metrics: PrincipalReportMetrics, metric: 'enrolled' | 'learners' | 'games' | 'activities') {
  if (metrics.state === 'withheld') return 'Withheld for privacy';
  if (metrics.state === 'no_data') return 'No eligible learners';
  return metrics[metric] ?? 'Unavailable';
}

export function displayMetric(value: number | string) {
  return typeof value === 'number' ? countFormat.format(value) : value;
}

export function trendMetric(kind: PrincipalReportKind) {
  if (kind === 'all') return { key: 'learners', label: 'Learners with activity' } as const;
  return { key: kind, label: activityLabels[kind] } as const;
}

export function principalReportDocument(report: PrincipalMonthlyReport): MonthlyReport {
  const trend = trendMetric(report.kind);
  return {
    scope: report.scope,
    school_name: report.school_name,
    period: report.period,
    kind: activityLabels[report.kind],
    title: 'Monthly school activity',
    period_status: report.in_progress ? 'In progress' : 'Complete month',
    generated_at: report.generated_at,
    timezone: 'Asia/Manila',
    grade: report.grade,
    section: null,
    columns: [
      { key: 'grade', label: 'Grade' },
      { key: 'enrolled', label: 'Enrolled learners' },
      { key: 'learners', label: 'Learners with activity' },
      { key: 'games', label: 'Completed quizzes' },
      { key: 'activities', label: 'Recorded activity completions' },
    ],
    rows: report.grades.map(row => ({
      grade: `Grade ${row.grade}`,
      enrolled: metricValue(row, 'enrolled'),
      learners: metricValue(row, 'learners'),
      games: metricValue(row, 'games'),
      activities: metricValue(row, 'activities'),
    })),
    summary: [
      { label: 'Learners with activity', value: metricValue(report.summary, 'learners') },
      { label: 'Completed quizzes', value: metricValue(report.summary, 'games') },
      { label: 'Recorded activity completions', value: metricValue(report.summary, 'activities') },
    ],
    sections: [{
      title: 'Three-month trend',
      columns: [{ key: 'month', label: 'Month' }, { key: 'value', label: trend.label }],
      rows: report.trend.map(row => ({
        month: reportMonthLabel(row.period),
        value: metricValue(row, trend.key),
      })),
    }],
    total: report.grades.length,
    limited: false,
    notes: report.enrollment_history_note ? [...principalReportNotes, report.enrollment_history_note] : principalReportNotes,
  };
}
