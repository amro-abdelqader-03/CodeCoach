import { useEffect, useMemo, useState } from 'react';
import { api, apiMessage, downloadApiFile, responseData } from '../shared/api.js';
import { Badge, Button, Icon, Panel, Page } from '../components/Ui.jsx';
import { formatDate } from '../shared/format.js';
import { useAdminUi } from '../store.js';

function GrowthChart({ buckets }) {
  const max = Math.max(1, ...buckets.map((bucket) => Number(bucket.count || 0)));
  if (!buckets.length) return <div className="mt-8 flex min-h-56 items-end gap-2 border-b border-l border-outline-variant/30 px-2 sm:gap-3"><p className="pb-4 text-sm text-on-surface-variant">No registration activity in this range.</p></div>;
  return <div className="mt-8 flex min-h-56 items-end gap-2 border-b border-l border-outline-variant/30 px-2 sm:gap-3">{buckets.map((bucket, index) => <div className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2" key={`${bucket.label}-${index}`} title={`${bucket.label}: ${bucket.count} users`}><span className="text-xs text-on-surface-variant">{bucket.count}</span><div className="w-full rounded-t bg-gradient-to-t from-primary-container to-secondary" style={{ height: `${bucket.count === 0 ? 0 : Math.max(8, Math.round(Number(bucket.count) / max * 150))}px` }} /><span className="max-w-full truncate text-[10px] text-outline sm:text-xs">{bucket.label}</span></div>)}</div>;
}

function DifficultyChart({ values }) {
  const max = Math.max(1, ...values.map((entry) => Number(entry.count || 0)));
  return <div className="mt-7 space-y-5">{values.map((entry, index) => <div key={`${entry.label}-${index}`}><div className="mb-2 flex justify-between text-sm"><span>{entry.label}</span><span className="font-label-mono text-secondary">{entry.count}</span></div><div className="h-2 rounded-full bg-surface-container-high"><div className="h-full rounded-full bg-gradient-to-r from-primary-container to-secondary" style={{ width: `${entry.count === 0 ? 0 : Math.max(6, Math.round(Number(entry.count) / max * 100))}%` }} /></div></div>)}</div>;
}

export default function ReportsPage() {
  const { setMessage } = useAdminUi();
  const query = useMemo(() => new URLSearchParams(window.location.search), []);
  const [range, setRange] = useState(['7', '30', '365'].includes(query.get('range')) ? query.get('range') : '30');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [exportBusy, setExportBusy] = useState(false);
  const [reloadIndex, setReloadIndex] = useState(0);

  useEffect(() => {
    let current = true;
    setError('');
    api(`reports?range=${encodeURIComponent(range)}`).then((response) => {
      if (current) setReport(responseData(response));
    }).catch((requestError) => {
      if (!current) return;
      setError(apiMessage(requestError));
      setMessage(apiMessage(requestError));
    });
    return () => { current = false; };
  }, [range, reloadIndex, setMessage]);

  async function exportReport(event) {
    event.preventDefault();
    setExportBusy(true);
    try {
      await downloadApiFile(`reports/export?range=${encodeURIComponent(range)}`, 'smart-coach-report.csv');
    } catch (requestError) {
      setMessage(apiMessage(requestError));
    } finally {
      setExportBusy(false);
    }
  }

  const metrics = report?.metrics || {};
  const reviews = Array.isArray(report?.recent_reviews) ? report.recent_reviews : [];
  const difficulties = Array.isArray(report?.challenge_difficulty) ? report.challenge_difficulty : [];
  const statuses = Array.isArray(report?.appointment_statuses) ? report.appointment_statuses : [];

  return <Page extraClass="space-y-6">
    <section className="admin-page-header"><div><p className="admin-eyebrow">Platform insights</p><h1 className="admin-page-heading">Reports</h1><p className="admin-page-description">Live activity from <span>{report?.start_date || '—'}</span> through today.</p></div><div className="flex flex-wrap items-center gap-2"><label className="sr-only" htmlFor="report-range">Report time range</label><select id="report-range" className="form-control min-w-40" value={range} onChange={(event) => setRange(event.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="365">Last 12 months</option></select><Button variant="secondary" type="button" onClick={() => setReloadIndex((value) => value + 1)}>Update</Button><Button variant="primary" type="button" disabled={exportBusy} onClick={exportReport}><Icon className="text-lg">download</Icon>{exportBusy ? 'Exporting…' : 'Export CSV'}</Button></div></section>
    {error && <p className="rounded-xl border border-error/20 bg-error-container/20 px-4 py-3 text-sm text-error" role="alert">{error}</p>}
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Report metrics">{[['new_users', 'New users'], ['new_challenges', 'Challenges created'], ['ai_reviews', 'AI reviews'], ['average_ai_score', 'Average AI score'], ['human_reviews', 'Human evaluations'], ['human_pass_rate', 'Human pass rate']].map(([key, label]) => { const value = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(Number(metrics[key] ?? 0)); return <article className="admin-stat-card" key={key}><p className="text-sm text-on-surface-variant">{label}</p><p className="mt-3 font-headline-xl text-headline-xl font-semibold">{key === 'human_pass_rate' ? `${value}%` : value}</p></article>; })}</section>
    <section className="grid gap-5 xl:grid-cols-2"><Panel className="p-5"><h2 className="admin-panel-title">User growth</h2><p className="admin-panel-copy">New learner accounts by period</p><GrowthChart buckets={Array.isArray(report?.user_growth) ? report.user_growth : []} /></Panel>
      <Panel className="p-5"><h2 className="admin-panel-title">Challenges by difficulty</h2><p className="admin-panel-copy">Challenges created in this range</p><DifficultyChart values={difficulties} /><div className="mt-7 border-t border-white/5 pt-5"><h3 className="text-sm font-semibold">Appointment activity</h3><div className="mt-3 flex flex-wrap gap-2">{statuses.map((entry, index) => <Badge key={`${entry.label}-${index}`}>{entry.label}: {entry.count}</Badge>)}</div></div></Panel>
    </section>
    <Panel><div className="admin-panel-header"><div><h2 className="admin-panel-title">Recent human evaluations</h2><p className="admin-panel-copy">Completed review records in <span>{String(report?.range_label || 'the selected range').toLowerCase()}</span></p></div></div><div className="overflow-x-auto"><table className="admin-table min-w-[42rem]"><thead><tr><th>Challenge</th><th>Learner</th><th>Evaluator</th><th>Score</th><th>Completed</th></tr></thead><tbody>{report ? (reviews.length ? reviews.map((review) => { const score = Number(review.human_score ?? 0); return <tr key={review.id}><td>{review.challenge?.title || 'General evaluation'}</td><td>{review.user?.name || 'Deleted user'}</td><td>{review.evaluator?.name || 'Deleted evaluator'}</td><td><Badge variant={score >= 80 ? 'accent' : ''}>{score}/100</Badge></td><td>{formatDate(review.completed_at, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td></tr>; }) : <tr><td colSpan="5" className="py-8 text-center text-on-surface-variant">No completed human evaluations in this range.</td></tr>) : <tr><td colSpan="5" className="admin-empty">Loading reviews…</td></tr>}</tbody></table></div></Panel>
  </Page>;
}
