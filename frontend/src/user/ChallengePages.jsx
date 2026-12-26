import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiMessage, storageUrl, userApi } from "../shared/api.js";
import { Alert, ChallengeCard, Heading, useRequest } from "./UserUi.jsx";
import { useUser } from "./UserContext.js";
import challengeFallbackCover from "../assets/challenge-cover-fallback.svg";
import "./challenge-browser.css";

export function ChallengesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';
  const difficulty = searchParams.get('difficulty') || '';
  const sort = searchParams.get('sort') || 'newest';
  const requestedPage = Number(searchParams.get('page') || 1);
  const currentPage = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const [searchDraft, setSearchDraft] = useState(searchQuery);

  useEffect(() => setSearchDraft(searchQuery), [searchQuery]);

  const queryString = searchParams.toString();
  const { data, loading, error } = useRequest(`challenges${queryString ? `?${queryString}` : ''}`);
  const communityPage = data?.challenges;
  const challenges = communityPage?.data || [];
  const total = Number(communityPage?.total || 0);
  const lastPage = Math.max(1, Number(communityPage?.last_page || 1));
  const mine = data?.myChallenges?.data || data?.myChallenges || [];

  useEffect(() => {
    if (communityPage && currentPage > lastPage && total > 0) {
      const next = new URLSearchParams(searchParams);
      next.set('page', String(lastPage));
      setSearchParams(next, { replace: true });
    }
  }, [communityPage?.current_page, communityPage?.last_page, currentPage, lastPage, total]);

  function updateQuery(changes, replace = false) {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined) next.delete(key);
      else next.set(key, String(value));
    });
    next.set('page', '1');
    setSearchParams(next, { replace });
  }

  function goToPage(page) {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(page));
    setSearchParams(next);
  }

  const pageStart = Math.max(1, Math.min(currentPage - 2, lastPage - 4));
  const pageNumbers = Array.from({ length: Math.min(5, lastPage) }, (_, index) => pageStart + index);

  return <section className="user-content challenge-browser">
    <Heading eyebrow="Practice and share" title="Frontend challenges" copy="Build a real interface, one focused task at a time." action={<Link className="user-button" to="/challenges/create">＋ Create challenge</Link>} />
    {error && <Alert>{error}</Alert>}
    {mine.length > 0 && <><h2 className="user-subheading">My challenges</h2><div className="user-challenge-grid">{mine.map(item => <ChallengeCard challenge={item} key={item.id} />)}</div></>}
    <header className="challenge-browser-heading"><div><h2 className="user-subheading">Community library</h2><p className="user-muted">{total} {total === 1 ? 'challenge' : 'challenges'} available</p></div></header>
    <form className="challenge-browser-filters" onSubmit={event => { event.preventDefault(); updateQuery({ q: searchDraft.trim() }); }}>
      <label className="challenge-browser-search"><span>Search challenges</span><input type="search" value={searchDraft} onChange={event => setSearchDraft(event.target.value)} placeholder="Search title or description" /></label>
      <label><span>Difficulty</span><select value={difficulty} onChange={event => updateQuery({ difficulty: event.target.value })}><option value="">All difficulties</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
      <label><span>Sort by</span><select value={sort} onChange={event => updateQuery({ sort: event.target.value === 'newest' ? '' : event.target.value })}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="title_asc">Title A–Z</option><option value="title_desc">Title Z–A</option><option value="difficulty">Difficulty</option></select></label>
      <button className="user-button user-button--soft" type="submit">Search</button>
    </form>
    {loading ? <p className="user-muted" role="status">Loading challenges…</p> : challenges.length ? <div className="user-challenge-grid">{challenges.map(item => <ChallengeCard challenge={item} key={item.id} />)}</div> : <p className="user-card challenge-browser-empty">No challenges match those filters. Try another search or difficulty.</p>}
    {!loading && total > 0 && <nav className="challenge-pagination" aria-label="Challenge pages">
      <p className="challenge-pagination-count">Showing {communityPage?.from || 0}–{communityPage?.to || 0} of {total}</p>
      <div className="challenge-pagination-controls">
        <button className="user-button user-button--soft" type="button" onClick={() => goToPage(currentPage - 1)} disabled={currentPage <= 1}>Previous</button>
        {pageNumbers.map(page => <button className={`challenge-page-number${page === currentPage ? ' is-active' : ''}`} type="button" key={page} onClick={() => goToPage(page)} aria-current={page === currentPage ? 'page' : undefined} aria-label={`Page ${page}`}>{page}</button>)}
        <button className="user-button user-button--soft" type="button" onClick={() => goToPage(currentPage + 1)} disabled={currentPage >= lastPage}>Next</button>
      </div>
      <p className="challenge-pagination-current">Page {currentPage} of {lastPage}</p>
    </nav>}
  </section>;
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
