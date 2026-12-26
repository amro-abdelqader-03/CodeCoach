import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiMessage, storageUrl, userApi } from "../shared/api.js";
import { Alert, ChallengeCard, Heading, useRequest } from "./UserUi.jsx";
import { useUser } from "./UserContext.js";

export function ChallengesPage() {
  const {
    data,
    loading,
    error
  } = useRequest('challenges');
  const challenges = data?.challenges?.data || data?.challenges || [];
  const mine = data?.myChallenges?.data || data?.myChallenges || [];
  return <section className="user-content"><Heading eyebrow="Practice and share" title="Frontend challenges" copy="Build a real interface, one focused task at a time." action={<Link className="user-button" to="/challenges/create">＋ Create challenge</Link>} />{error && <Alert>{error}</Alert>}{loading ? <p className="user-muted">Loading challenges…</p> : <>{mine.length > 0 && <><h2 className="user-subheading">My challenges</h2><div className="user-challenge-grid">{mine.map(item => <ChallengeCard challenge={item} key={item.id} />)}</div></>}<h2 className="user-subheading">Community library</h2><div className="user-challenge-grid">{challenges.map(item => <ChallengeCard challenge={item} key={item.id} />)}</div>{challenges.length === 0 && <p className="user-card">No published challenges yet. Sign in to create the first one.</p>}</>}</section>;
}

export function ChallengePage() {
  const {
    id
  } = useParams();
  const {
    user
  } = useUser();
  const {
    data,
    loading,
    error
  } = useRequest(`challenges/${id}`);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  if (loading) return <p className="user-content user-muted">Loading challenge…</p>;
  const challenge = data?.challenge;
  if (!challenge) return <section className="user-content"><Alert>{error || 'Challenge not found.'}</Alert><Link to="/challenges">Back to challenges</Link></section>;
  const submitTask = async (event, task) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    const body = new FormData(event.currentTarget);
    try {
      const result = await userApi(`challenges/${id}/tasks/${task.id}/submissions`, {
        method: 'POST',
        data: body
      });
      window.location.assign(`/ai-evaluation/${result.submission.id}`);
    } catch (e) {
      setMessage(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };
  async function publish() {
    setBusy(true);
    try {
      const result = await userApi(`challenges/${id}/publish`, {
        method: 'POST'
      });
      setMessage(result.message);
      window.location.reload();
    } catch (e) {
      setMessage(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return <section className="user-content"><Link className="user-inline-link" to="/challenges">← All challenges</Link><article className="user-detail"><div className="user-detail-cover">{challenge.image && <img src={storageUrl(challenge.image)} alt="" />}</div><div className="user-detail-body"><p className="user-eyebrow">{challenge.difficulty} · by {challenge.user?.name || 'Smart Coach'}</p><h1>{challenge.title}</h1><p>{challenge.description}</p><Alert>{message}</Alert>{data.isOwner && challenge.status === 'draft' && <section className="user-card"><h2>Your draft challenge</h2><p>Complete every task and earn three passing human reviews to publish it.</p><p className="user-muted">Passing reviews: {data.passingHumanEvaluations}/3</p><button className="user-button" disabled={busy || !data.allTasksComplete || data.passingHumanEvaluations < 3} onClick={publish}>Publish challenge</button></section>}{data.taskProgress?.map(({
          task,
          latestSubmission,
          completed,
          unlocked
        }, index) => <section className="user-task" key={task.id}><div className="user-task-heading"><div><p className="user-eyebrow">Task {index + 1} · {completed ? 'Complete' : unlocked ? 'Ready' : 'Locked'}</p><h2>{task.description}</h2></div></div>{task.skills?.length > 0 && <p className="user-muted">Skills: {task.skills.join(', ')}</p>}{latestSubmission && <p className="user-muted">Latest: {latestSubmission.submission_file_name} · {latestSubmission.ai_score ?? 'Pending'}{latestSubmission.ai_score !== null ? '/100' : ''} <Link to={`/ai-evaluation/${latestSubmission.id}`}>View review</Link></p>}{user && unlocked && <form className="user-inline-form" onSubmit={event => submitTask(event, task)}><label>Upload source file<input type="file" name="submission_file" required accept=".html,.css,.js,.jsx,.ts,.tsx,.vue,.json,.txt" /></label><button className="user-button" disabled={busy}>{busy ? 'Reviewing…' : 'Submit for AI review'}</button></form>}{!user && <p className="user-muted"><Link to="/login">Sign in</Link> to submit your work.</p>}</section>)}</div></article></section>;
}

export function CreateChallengePage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [genBusy, setGenBusy] = useState(false);
  async function generate(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setGenBusy(true);
    setMessage('Generating a challenge from your reference…');
    try {
      const result = await userApi('challenges/generate', {
        method: 'POST',
        data: form
      });
      setDraft(result.challenge);
      setMessage(result.notice || 'Review and edit the generated challenge before saving.');
    } catch (e) {
      setMessage(apiMessage(e));
    } finally {
      setGenBusy(false);
    }
  }
  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = new FormData();
    ['title', 'description', 'difficulty'].forEach(key => {
      if (form.get(key) instanceof File && !form.get(key).name) return;
      if (form.has(key)) body.append(key, form.get(key));
    });
    [0, 1, 2].forEach(i => {
      body.append(`tasks[${i}][description]`, form.get(`task_${i}`));
      body.append(`tasks[${i}][skills]`, form.get(`skills_${i}`) || '');
    });
    setBusy(true);
    try {
      const result = await userApi('challenges', {
        method: 'POST',
        data: body
      });
      navigate(`/challenges/${result.challenge.id}`);
    } catch (e) {
      setMessage(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return <section className="user-content"><Heading eyebrow="Create and teach" title="Turn a website into a challenge" copy="Add a public website or reference screenshots. The local AI generator drafts three tasks for you to edit." /><form className="user-card user-form" onSubmit={generate}><label>Public website URL<input type="url" name="website_url" placeholder="https://example.com" /></label><label>Reference screenshots (up to 3)<input type="file" name="screenshots[]" accept="image/png,image/jpeg,image/webp" multiple /></label><button className="user-button" disabled={genBusy}>{genBusy ? 'Generating…' : '✦ Generate challenge'}</button></form><Alert>{message}</Alert>{draft && <form className="user-card user-form" onSubmit={save}><p className="user-eyebrow">Review and edit your draft</p>{draft.cover_image && <figure className="user-generated-cover"><img src={draft.cover_image} alt={`Generated cover for ${draft.title}`} /><figcaption>Your AI generated cover will be saved with this challenge.</figcaption></figure>}<label>Title<input name="title" defaultValue={draft.title} required maxLength="255" /></label><label>Difficulty<select name="difficulty" defaultValue={draft.difficulty}><option>easy</option><option>medium</option><option>hard</option></select></label><label>Challenge brief<textarea name="description" defaultValue={draft.description} required maxLength="12000" /></label>{draft.tasks?.slice(0, 3).map((task, index) => <fieldset className="user-task" key={index}><legend>Task {index + 1}</legend><label>Task description<textarea name={`task_${index}`} defaultValue={task.description} required maxLength="1200" /></label><label>Skills<input name={`skills_${index}`} defaultValue={(task.skills || []).join(', ')} /></label></fieldset>)}<button className="user-button" disabled={busy}>{busy ? 'Saving…' : 'Save draft challenge'}</button></form>}</section>;
}
