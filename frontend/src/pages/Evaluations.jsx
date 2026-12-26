import { useMemo } from 'react';
import { Badge, DataTable, Page, Panel } from '../components/Ui.jsx';
import usePagedList from '../shared/usePagedList.js';
import { formatDate } from '../shared/format.js';
import { useAdminUi } from '../store.js';

function SubmissionRow({ submission }) {
  const aiScore = submission.ai_score === null || submission.ai_score === undefined ? '—' : `${submission.ai_score}/100`;
  const peerScore = submission.appointment?.human_score === null || submission.appointment?.human_score === undefined ? '—' : `${submission.appointment.human_score}/100`;
  const status = String(submission.status || 'unknown').replaceAll('_', ' ');
  return <tr key={submission.id}><td><span className="font-medium">{submission.challenge?.title || 'Deleted challenge'}</span><span className="mt-1 block text-xs text-on-surface-variant">{submission.task?.description || submission.submission_file_name || 'Submission'} · #{submission.id}</span></td><td>{submission.user?.name || 'Deleted learner'}</td><td className="font-label-mono text-secondary">{aiScore}</td><td className="font-label-mono text-secondary">{peerScore}</td><td><Badge variant={['peer_review', 'completed'].includes(submission.status) ? 'accent' : ''}>{status}</Badge></td><td className="text-on-surface-variant">{formatDate(submission.created_at, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td></tr>;
}

export default function EvaluationsPage() {
  const { searchTerm } = useAdminUi();
  const page = usePagedList('evaluations');
  const scores = page.data.map((item) => Number(item.ai_score)).filter(Number.isFinite);
  const stats = {
    total: page.data.length,
    pending: page.data.filter((item) => !['peer_review', 'completed'].includes(item.status)).length,
    peer: page.data.filter((item) => ['peer_review', 'completed'].includes(item.status)).length,
    average: scores.length ? `${(scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1)}%` : '—',
  };
  const rows = useMemo(() => {
    const query = String(searchTerm).trim().toLocaleLowerCase();
    return page.data.filter((submission) => !query || JSON.stringify(submission).toLocaleLowerCase().includes(query)).map((submission) => <SubmissionRow key={submission.id} submission={submission} />);
  }, [page.data, searchTerm]);

  return <Page>
    <section className="admin-page-header"><div><p className="admin-eyebrow">Quality assurance</p><h1 className="admin-page-heading">Evaluations</h1><p className="admin-page-description">AI reviews, score-gated peer reviews, and completed colleague feedback.</p></div></section>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Evaluation summary">{[['total', 'Submissions loaded'], ['pending', 'AI review pending'], ['peer', 'Peer reviews unlocked'], ['average', 'Average AI score (loaded)']].map(([key, label]) => <article className="admin-stat-card" key={key}><div className="text-sm text-on-surface-variant">{label}</div><p className="mt-3 font-headline-xl text-headline-xl font-semibold">{stats[key]}</p></article>)}</section>
    <Panel>
      <div className="admin-panel-header"><div><h2 className="admin-panel-title">Challenge submissions</h2><p className="admin-panel-copy">AI feedback and peer evaluation outcomes saved for each submission.</p></div></div>
      <DataTable columns={6} tableClass="min-w-[900px]" headings={['Challenge', 'Learner', 'AI score', 'Peer score', 'Status', 'Submitted']} rows={rows} loading={page.loading} error={page.error} empty="No challenge submissions yet." pagination={page.meta} onPage={page.reload} />
    </Panel>
  </Page>;
}
