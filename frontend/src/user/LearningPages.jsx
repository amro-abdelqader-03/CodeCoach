import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiMessage, userApi } from "../shared/api.js";
import { Alert, Heading, useRequest } from "./UserUi.jsx";
import { useUser } from "./UserContext.js";

export function CoachPage() {
  const {
    user
  } = useUser();
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function send(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const message = new FormData(form).get('message');
    setHistory(items => [...items, {
      role: 'user',
      content: message
    }]);
    setBusy(true);
    setError('');
    form.reset();
    try {
      const result = await userApi('coach/chat', {
        method: 'POST',
        data: {
          message,
          history
        }
      });
      setHistory(items => [...items, {
        role: 'assistant',
        content: result.reply
      }]);
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return <section className="user-content"><Heading eyebrow="Frontend learning assistant" title="AI Coach" copy="Ask about frontend concepts, debugging, responsive layouts, or your challenge work." />{!user ? <div className="user-card"><p>Sign in with a learner account to chat with the local AI coach.</p><Link className="user-button" to="/login">Sign in to chat</Link></div> : <div className="user-chat user-card"><div className="user-chat-history" aria-live="polite">{history.length === 0 && <p className="user-muted">Your conversation will appear here. Ask a frontend question to get started.</p>}{history.map((turn, index) => <article className={`user-chat-message user-chat-message--${turn.role}`} key={index}><b>{turn.role === 'user' ? 'You' : 'Coach'}</b><p>{turn.content}</p></article>)}</div><Alert>{error}</Alert><form className="user-inline-form" onSubmit={send}><label className="user-grow">Your message<textarea name="message" rows="2" maxLength="4000" required placeholder="Ask a frontend question…" /></label><button className="user-button" disabled={busy}>{busy ? 'Thinking…' : 'Send'}</button></form></div>}</section>;
}

export function EvaluationPage() {
  const {
    id
  } = useParams();
  const {
    data,
    loading,
    error
  } = useRequest(`submissions/${id}`);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  if (loading) return <p className="user-content user-muted">Loading evaluation…</p>;
  const submission = data?.submission;
  if (!submission) return <section className="user-content"><Alert>{error || 'Evaluation not found.'}</Alert></section>;
  async function retry() {
    setBusy(true);
    try {
      await userApi(`submissions/${id}/evaluate`, {
        method: 'POST'
      });
      window.location.reload();
    } catch (e) {
      setMessage(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return <section className="user-content"><Link className="user-inline-link" to={`/challenges/${submission.challenge_id}`}>← {submission.challenge?.title || 'Challenge'}</Link><Heading eyebrow="AI code review" title="Task evaluation" copy={`${submission.task?.description || 'Task'} · Submitted ${new Date(submission.created_at).toLocaleString()}`} /><Alert>{message || error}</Alert>{submission.status === 'ai_failed' ? <div className="user-card"><h2>Evaluation not available yet</h2><p>Your submission has been saved. Try the local AI review again.</p><button className="user-button" onClick={retry} disabled={busy}>{busy ? 'Retrying…' : 'Try again'}</button></div> : <><div className="user-score"><span>AI score</span><strong>{submission.ai_score ?? '—'}<small>/100</small></strong><p>{submission.ai_description}</p>{submission.ai_xp_awarded_at && <p>+10 XP for passing this task’s AI review.</p>}</div><div className="user-two-col"><ReviewList title="Strengths" values={submission.ai_strengths} /><ReviewList title="Areas to improve" values={submission.ai_weaknesses} /></div><section className="user-card"><h2>Challenge-wide human evaluations</h2>{data.challengeAppointments?.map(appointment => <p className="user-list-row" key={appointment.id}><span>{appointment.evaluator?.name || 'A colleague'}</span><strong>{appointment.human_score}/100</strong></p>)}{data.challengeAppointments?.length < 3 && <p className="user-muted">{data.challengeAppointments?.filter(a => a.status === 'completed' && a.human_score >= 80).length || 0} of 3 passing reviews needed to publish.</p>}<Link className="user-inline-link" to="/peer-evaluations">Find a human evaluation →</Link></section></>}</section>;
}

function ReviewList({
  title,
  values = []
}) {
  return <section className="user-card"><h2>{title}</h2><ul className="user-review-list">{values.map((value, index) => <li key={index}>{value}</li>)}</ul>{!values.length && <p className="user-muted">No notes were returned.</p>}</section>;
}

export function PeerEvaluationsPage() {
  const {
    data,
    loading,
    error
  } = useRequest('peer-evaluations', 30000);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function mutate(path, method, payload) {
    setBusy(true);
    setMessage('');
    try {
      const result = await userApi(path, {
        method,
        data: payload
      });
      setMessage(result.message || 'Saved.');
      window.location.reload();
    } catch (e) {
      setMessage(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <p className="user-content user-muted">Loading peer evaluations…</p>;
  return <section className="user-content"><Heading eyebrow="Learn together" title="Peer evaluations" copy="Offer time to review other learners, or book a review for your own challenge." /><Alert>{message || error}</Alert><div className="user-two-col user-appointment-grid"><section className="user-card"><h2>Offer evaluation time</h2><p className="user-muted">Slots are within five days and split into 15-minute appointments.</p><form className="user-form" onSubmit={e => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          mutate('peer-evaluations/slots', 'POST', values);
        }}><label>Start date and time<input type="datetime-local" name="start_date" required /></label><label>End date and time<input type="datetime-local" name="end_date" required /></label><label>Google Meet URL (optional)<input type="url" name="google_meet_link" placeholder="https://meet.google.com/..." /></label><button className="user-button" disabled={busy}>Offer time</button></form><h3>Your open times</h3>{data.mySlots?.map(slot => <p className="user-list-row" key={slot.id}><span>{new Date(slot.start_date).toLocaleString()} – {new Date(slot.end_date).toLocaleTimeString()}</span><button className="user-text-button" onClick={() => mutate(`peer-evaluations/slots/${slot.id}`, 'DELETE')}>Remove</button></p>)}</section><section className="user-card"><h2>Open review slots</h2>{data.openSlots?.map(slot => <form className="user-slot" key={slot.id} onSubmit={e => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          mutate(`peer-evaluations/slots/${slot.id}/book`, 'POST', values);
        }}><p><strong>{slot.evaluator?.name || 'Learner'}</strong> · {new Date(slot.start_date).toLocaleDateString()}</p><label>Challenge<select name="challenge_id" required>{data.eligibleChallenges?.map(challenge => <option key={challenge.id} value={challenge.id}>{challenge.title}</option>)}</select></label><label>Available time<select name="appointment_start" required>{(slot.available_start_times || []).map(time => <option key={time} value={time}>{new Date(time).toLocaleTimeString()}</option>)}</select></label><button className="user-button" disabled={busy || !data.eligibleChallenges?.length}>Book · 1 point</button></form>)}{!data.openSlots?.length && <p className="user-muted">No open review slots are available right now.</p>}</section></div><section className="user-card"><h2>Your appointments</h2>{data.myAppointments?.map(appointment => <p className="user-list-row" key={appointment.id}><span>{appointment.challenge?.title || 'Challenge evaluation'} · {new Date(appointment.start_date).toLocaleString()} · {appointment.status}{appointment.google_meet_link && <> · <a href={appointment.google_meet_link} target="_blank" rel="noreferrer">Join Google Meet</a></>}</span>{appointment.status === 'booked' && <button className="user-text-button" onClick={() => mutate(`peer-evaluations/appointments/${appointment.id}/cancel`, 'POST')}>Cancel</button>}{appointment.status === 'completed' && <strong>{appointment.human_score}/100</strong>}</p>)}</section><section className="user-card"><h2>Reviews waiting for you</h2>{data.appointmentsToEvaluate?.map(appointment => <ReviewForm key={appointment.id} appointment={appointment} criteria={data.humanCriteria} busy={busy} submit={values => mutate(`peer-evaluations/appointments/${appointment.id}/complete`, 'POST', values)} />)}{!data.appointmentsToEvaluate?.length && <p className="user-muted">No reviews are waiting for you.</p>}</section></section>;
}

function ReviewForm({
  appointment,
  criteria,
  busy,
  submit
}) {
  return <form className="user-review-form" onSubmit={e => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values = {
      feedback: form.get('feedback'),
      criteria: criteria.map((_, i) => form.get(`criteria_${i}`) === 'on')
    };
    submit(values);
  }}><h3>{appointment.challenge?.title || 'Challenge'} · {appointment.user?.name}</h3>{appointment.google_meet_link && <p><a className="user-button" href={appointment.google_meet_link} target="_blank" rel="noreferrer">Join Google Meet</a></p>}{(appointment.review_submissions || []).map(item => <p className="user-muted" key={item.id}>{item.task?.description}: {item.submission_file_name} — {item.ai_score}/100</p>)}{criteria?.map((criterion, index) => <label className="user-check" key={index}><input type="checkbox" name={`criteria_${index}`} />{criterion}</label>)}<label>Feedback<textarea name="feedback" minLength="10" maxLength="5000" required /></label><button className="user-button" disabled={busy}>Submit review</button></form>;
}
