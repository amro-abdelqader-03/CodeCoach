import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiMessage, responseData, storageUrl } from '../shared/api.js';
import { Badge, Icon, LinkButton, Page, Panel } from '../components/Ui.jsx';
import { isTrue } from '../shared/format.js';
import { useAdminUi } from '../store.js';

function ChallengeTask({ task, index }) {
  const skills = Array.isArray(task.skills) ? task.skills : [];
  return <article className="generator-task"><div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container/20 text-sm font-semibold text-secondary">{index + 1}</span><div className="min-w-0 flex-1"><p className="font-medium leading-6">{task.description || ''}</p><div className="mt-3 flex flex-wrap gap-2">{skills.length ? skills.map((skill, skillIndex) => <Badge key={`${skill}-${skillIndex}`}>{skill}</Badge>) : <span className="text-xs text-on-surface-variant">No skill tags</span>}</div></div><Badge variant={task.status === 'complete' ? 'accent' : ''}>{task.status || 'incomplete'}</Badge></div></article>;
}

export function ChallengeDetailsPage() {
  const { setMessage } = useAdminUi();
  const id = new URLSearchParams(window.location.search).get('id');
  const [challenge, setChallenge] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) {
      setMessage('Choose a challenge from the challenge list first.');
      return undefined;
    }
    let current = true;
    api(`challenges/${encodeURIComponent(id)}`).then((response) => {
      if (current) setChallenge(responseData(response));
    }).catch((requestError) => {
      if (!current) return;
      setError(apiMessage(requestError));
      setMessage(apiMessage(requestError));
    });
    return () => { current = false; };
  }, [id, setMessage]);

  const tasks = Array.isArray(challenge?.tasks) ? challenge.tasks : [];
  const difficultyVariant = challenge?.difficulty === 'hard' ? 'danger' : 'accent';
  return <Page narrow>
    <header className="admin-page-header"><div><Link className="inline-flex items-center gap-1 text-sm font-medium text-secondary hover:text-primary" to="/admin/challenges"><Icon className="text-base">arrow_back</Icon>Back to challenges</Link><p className="admin-eyebrow mt-4">Challenge details</p><h1 className="admin-page-heading">{error ? 'Challenge unavailable' : challenge?.title || 'Loading challenge…'}</h1><p className="admin-page-description">Review the challenge brief, owner, and learning tasks.</p></div><LinkButton variant="primary" to={`/admin/challenges/form?id=${encodeURIComponent(id || '')}`}><Icon className="text-lg">edit</Icon>Edit challenge</LinkButton></header>
    <Panel className="overflow-hidden"><>{challenge?.image && <img src={storageUrl(challenge.image)} alt={challenge.title || ''} className="max-h-[28rem] w-full object-cover" />}<div className="space-y-4 p-5 sm:p-7"><div className="flex flex-wrap items-center gap-2"><Badge variant={difficultyVariant}>{challenge?.difficulty || '—'} difficulty</Badge><Badge>{challenge ? `${tasks.length} tasks` : '— tasks'}</Badge></div><p className="whitespace-pre-line leading-7 text-on-surface-variant">{challenge?.description || ''}</p><div className="border-t border-white/10 pt-4 text-sm"><span className="text-on-surface-variant">Owner</span><span className="ml-2 font-medium">{challenge?.user?.name || 'Unassigned'}</span></div></div></></Panel>
    <Panel className="p-5 sm:p-6" aria-labelledby="challenge-tasks-heading"><div className="mb-4"><h2 id="challenge-tasks-heading" className="admin-panel-title">Learning tasks</h2><p className="admin-panel-copy">The steps learners follow to complete this challenge.</p></div><div className="grid gap-3">{challenge ? (tasks.length ? tasks.map((task, index) => <ChallengeTask key={task.id || index} task={task} index={index + 1} />) : <p className="text-sm text-on-surface-variant">No tasks have been added yet.</p>) : <p className="text-sm text-on-surface-variant">Loading tasks…</p>}</div></Panel>
  </Page>;
}

const recordConfig = {
  user: { path: 'users', label: 'User', list: '/admin/users', edit: '/admin/users/form' },
  item: { path: 'shop-items', label: 'Shop item', list: '/admin/shop-items', edit: '/admin/shop-items/form' },
  appointment: { path: 'appointments', label: 'Appointment', list: '/admin/appointments', edit: '/admin/appointments/form' },
};

export function RecordDetailsPage() {
  const { setMessage } = useAdminUi();
  const params = new URLSearchParams(window.location.search);
  const type = params.get('type') || 'appointment';
  const id = params.get('id');
  const config = recordConfig[type] || recordConfig.appointment;
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) {
      setMessage('Choose a record from its list first.');
      return undefined;
    }
    let current = true;
    api(`${config.path}/${encodeURIComponent(id)}`).then((response) => {
      if (current) setRecord(responseData(response));
    }).catch((requestError) => {
      if (!current) return;
      setError(apiMessage(requestError));
      setMessage(apiMessage(requestError));
    });
    return () => { current = false; };
  }, [config.path, id, setMessage]);

  const excluded = new Set(['password', 'remember_token', 'image', 'user', 'evaluator', 'challenge', 'tasks']);
  const fields = Object.entries(record || {}).filter(([key]) => !excluded.has(key));
  if (type === 'appointment' && record) fields.push(['Evaluator', record.evaluator?.name], ['Learner', record.user?.name]);
  const title = record?.name || record?.title || (id ? `${config.label} #${id}` : 'Loading record…');

  return <Page narrow extraClass="">
    <header className="admin-page-header"><div><Link className="inline-flex items-center gap-1 text-sm font-medium text-secondary hover:text-primary" to={config.list}><Icon className="text-base">arrow_back</Icon>Back</Link><p className="admin-eyebrow mt-4">Record details</p><h1 className="admin-page-heading">{error ? 'Record unavailable' : title}</h1><p className="admin-page-description">Review this record and its current values.</p></div>{record && <LinkButton variant="secondary" to={`${config.edit}?id=${encodeURIComponent(id)}`}>Edit record</LinkButton>}</header>
    {type === 'item' && record && <Panel className="p-5 sm:p-6"><div className="flex flex-col gap-5 sm:flex-row sm:items-center"><img src={storageUrl(record.image)} alt={record.name || ''} className="h-32 w-32 rounded-2xl border border-white/10 object-cover" /><div><p className="admin-eyebrow">{String(record.type || '').toUpperCase()}</p><h2 className="mt-1 text-2xl font-semibold">{record.name || 'Shop item'}</h2><p className="mt-2 text-on-surface-variant">{new Intl.NumberFormat().format(Number(record.price || 0))} {String(record.currency || '').toUpperCase()}</p><Badge variant={isTrue(record.is_active) ? 'accent' : ''}>{isTrue(record.is_active) ? 'Available in shop' : 'Hidden from shop'}</Badge></div></div></Panel>}
    <Panel className="p-5 sm:p-6"><h2 className="admin-panel-title mb-4">Record information</h2><dl className="admin-record-list">{record ? fields.map(([key, value]) => <div className="admin-record-item" key={key}><dt className="admin-record-label">{String(key).replaceAll('_', ' ')}</dt><dd className="admin-record-value">{value === null || value === '' || value === undefined ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value)}</dd></div>) : <div className="admin-record-item"><dt className="admin-record-label">Loading</dt><dd className="admin-record-value">—</dd></div>}</dl></Panel>
  </Page>;
}
