import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiMessage, userApi } from "../shared/api.js";
import { formatDate } from "../shared/format.js";
import { Alert, Heading, useRequest } from "./UserUi.jsx";
import { useUser } from "./UserContext.js";
import './peer-evaluations.css';

export function CoachPage() {
  const {
    user,
    loading: userLoading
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
  return <section className="user-content"><Heading eyebrow="Frontend learning assistant" title="AI Coach" copy="Ask about frontend concepts, debugging, responsive layouts, or your challenge work." />{userLoading ? <div className="user-card user-muted" role="status">Checking your plan…</div> : !user ? <div className="user-card"><p>Sign in with a learner account to chat with the local AI coach.</p><Link className="user-button" to="/login">Sign in to chat</Link></div> : !user.has_premium_access ? <div className="user-card coach-locked" role="status"><span className="coach-locked__icon material-symbols-outlined" aria-hidden="true">lock</span><div><p className="user-eyebrow">Premium feature</p><h2>Unlock AI Coach</h2><p className="user-muted">AI Coach is available with an active Premium plan. Upgrade to get personalized help with frontend concepts, debugging, responsive layouts, and challenge work.</p><Link className="user-button" to="/#pricing">Upgrade to Premium</Link></div></div> : <div className="user-chat user-card"><div className="user-chat-history" aria-live="polite">{history.length === 0 && <p className="user-muted">Your conversation will appear here. Ask a frontend question to get started.</p>}{history.map((turn, index) => <article className={`user-chat-message user-chat-message--${turn.role}`} key={index}><b>{turn.role === 'user' ? 'You' : 'Coach'}</b><p>{turn.content}</p></article>)}</div><Alert>{error}</Alert><form className="user-inline-form" onSubmit={send}><label className="user-grow">Your message<textarea name="message" rows="2" maxLength="4000" required placeholder="Ask a frontend question…" /></label><button className="user-button" disabled={busy}>{busy ? 'Thinking…' : 'Send'}</button></form></div>}</section>;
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
  const [slotDialogOpen, setSlotDialogOpen] = useState(false);
  const [slotError, setSlotError] = useState('');
  const [selectedSlotDay, setSelectedSlotDay] = useState('');
  const [slotStartTime, setSlotStartTime] = useState('');
  const [slotEndTime, setSlotEndTime] = useState('');
  const dialogRef = useRef(null);
  const openSlotButtonRef = useRef(null);

  useEffect(() => {
    if (!slotDialogOpen) return undefined;
    const trigger = openSlotButtonRef.current;
    (dialogRef.current?.querySelector('.peer-day-option:not(:disabled)') || dialogRef.current?.querySelector('.peer-modal-close'))?.focus();
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSlotDialogOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]')];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('keydown', closeOnEscape);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [slotDialogOpen]);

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

  async function createSlot(event) {
    event.preventDefault();
    setSlotError('');
    const values = {
      start_date: localDateTimeValue(selectedSlotDay, slotStartTime),
      end_date: slotEndTime,
    };
    const start = new Date(values.start_date);
    const end = new Date(values.end_date);
    const now = new Date();
    const maxDate = new Date(now);
    maxDate.setDate(maxDate.getDate() + 5);
    const minutes = (end.getTime() - start.getTime()) / 60000;

    if (!selectedSlotDay || !slotStartTime || Number.isNaN(start.getTime()) || start <= now) {
      setSlotError('Choose a start time in the future.');
      return;
    }
    if (!slotEndTime || Number.isNaN(end.getTime()) || end <= start) {
      setSlotError('Choose an end time after the start time.');
      return;
    }
    if (start > maxDate || end > maxDate) {
      setSlotError('Evaluation slots must be within the next five days.');
      return;
    }
    if (minutes < 15 || minutes > 120 || minutes % 15 !== 0) {
      setSlotError('Choose a duration from 15 minutes to 2 hours in 15-minute increments.');
      return;
    }
    if (getBusyRanges(data).some(range => intervalOverlaps(start, end, range.start, range.end))) {
      setSlotError('That time conflicts with an existing slot or booked review. Choose another time.');
      return;
    }

    setBusy(true);
    setMessage('');
    try {
      const result = await userApi('peer-evaluations/slots', { method: 'POST', data: values });
      setSlotDialogOpen(false);
      setMessage(result.message || 'Your slot is open.');
      window.location.reload();
    } catch (e) {
      setSlotError(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="user-content user-muted">Loading peer evaluations…</p>;
  const now = new Date();
  const maxSlotDate = new Date(now);
  maxSlotDate.setDate(maxSlotDate.getDate() + 5);
  const busyRanges = getBusyRanges(data);
  const dayChoices = nextFiveLocalDays(now).map(date => ({ date, key: localDateKey(date), available: hasAvailableSlotOnDay(date, busyRanges, now, maxSlotDate) }));
  const selectedDayDate = dayChoices.find(day => day.key === selectedSlotDay)?.date;
  const startDate = selectedDayDate && slotStartTime ? localDateTimeValue(selectedSlotDay, slotStartTime) : '';
  const startMoment = startDate ? new Date(startDate) : null;
  const startConflicts = startMoment && busyRanges.some(range => intervalOverlaps(startMoment, new Date(startMoment.getTime() + 15 * 60000), range.start, range.end));
  const endTimeOptions = startMoment && startMoment > now && !startConflicts
    ? validEndTimes(startMoment, busyRanges, maxSlotDate)
    : [];
  return <section className="user-content peer-review-page">
    <header className="peer-review-heading"><div><p className="user-eyebrow">PEER WORKSPACE</p><h1>Peer Reviews</h1><p>Manage your availability and peer review sessions.</p></div><button ref={openSlotButtonRef} className="user-button peer-open-slot-button" type="button" onClick={() => { setSlotError(''); setSlotDialogOpen(true); }}><span className="material-symbols-outlined" aria-hidden="true">add</span>Open a Slot</button></header>
    <Alert>{message || error}</Alert>

    <section className="peer-section" aria-labelledby="peer-open-slots-heading">
      <div className="peer-section-heading"><div><h2 id="peer-open-slots-heading">Open Slots</h2><p>Manage your availability or book an eligible review time.</p></div><span>{(data.mySlots?.length || 0) + (data.openSlots?.length || 0)} available</span></div>
      <div className="peer-subsection"><h3>Your availability</h3>
        {data.mySlots?.length ? <ul className="peer-list">{data.mySlots.map(slot => <li className="peer-list-row peer-own-slot" key={slot.id}><div className="peer-list-main"><span className="peer-date-mark">{new Date(slot.start_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span><div><strong>{formatDate(slot.start_date, { weekday: 'long', month: 'long', day: 'numeric' })}</strong><span>{new Date(slot.start_date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} – {new Date(slot.end_date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span></div></div><span className="peer-status peer-status-open" role="status" aria-label="Slot available">Open</span><button className="peer-action-danger" type="button" disabled={busy} onClick={() => mutate(`peer-evaluations/slots/${slot.id}`, 'DELETE')}>Remove</button></li>)}</ul> : <p className="peer-empty-line">No open slots yet. Open a slot when you’re ready to review.</p>}
      </div>
      <div className="peer-subsection peer-booking-subsection"><h3>Book another learner’s slot</h3><p className="peer-subsection-copy">Choose an open time and an eligible challenge to schedule your peer review.</p>
        {data.openSlots?.length ? <ul className="peer-available-list">{data.openSlots.map(slot => <li className="peer-available-row" key={slot.id}><div className="peer-available-summary"><span className="peer-date-mark">{new Date(slot.start_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span><div><strong>{slot.evaluator?.name || 'Learner'}</strong><span>{new Date(slot.start_date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · {new Date(slot.start_date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} – {new Date(slot.end_date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span></div><span className="peer-status peer-status-open" role="status" aria-label="Slot available">Open</span></div><form className="peer-booking-form" onSubmit={event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget)); mutate(`peer-evaluations/slots/${slot.id}/book`, 'POST', values); }}><label><span>Challenge</span><select name="challenge_id" required disabled={!data.eligibleChallenges?.length}><option value="">Choose a challenge</option>{data.eligibleChallenges?.map(challenge => <option key={challenge.id} value={challenge.id}>{challenge.title}</option>)}</select></label><label><span>Available time</span><select name="appointment_start" required><option value="">Choose a time</option>{(slot.available_start_times || []).map(time => <option key={time} value={time}>{new Date(time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</option>)}</select></label><button className="user-button peer-book-button" type="submit" disabled={busy || !data.eligibleChallenges?.length}>Book · 1 point</button></form></li>)}</ul> : <p className="peer-empty-line">No review slots are available to book right now.</p>}
        {!data.eligibleChallenges?.length && data.openSlots?.length > 0 && <p className="peer-inline-note">Complete and receive AI evaluations for every task in a challenge before booking its peer review.</p>}
      </div>
    </section>

    <section className="peer-section" aria-labelledby="peer-appointments-heading">
      <div className="peer-section-heading"><div><h2 id="peer-appointments-heading">Your Appointments</h2><p>Sessions you have booked with other learners.</p></div><span>{data.myAppointments?.length || 0}</span></div>
      {data.myAppointments?.length ? <ul className="peer-list">{data.myAppointments.map(appointment => <li className="peer-list-row peer-appointment-row" key={appointment.id}><span className="peer-date-mark">{new Date(appointment.start_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span><div className="peer-list-main"><div><strong>{appointment.challenge?.title || 'Challenge evaluation'}</strong><span>With {appointment.evaluator?.name || 'your peer'} · {new Date(appointment.start_date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · {new Date(appointment.start_date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}–{new Date(appointment.end_date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span></div></div><span className={`peer-status peer-status-${appointment.status}`}>{appointment.status}</span>{appointment.google_meet_link && <a className="peer-action-link" href={appointment.google_meet_link} target="_blank" rel="noreferrer">Join meeting<span className="material-symbols-outlined">open_in_new</span></a>}{appointment.status === 'booked' && <button className="peer-action-danger" type="button" disabled={busy} onClick={() => mutate(`peer-evaluations/appointments/${appointment.id}/cancel`, 'POST')}>Cancel</button>}{appointment.status === 'completed' && <strong className="peer-score">{appointment.human_score}/100</strong>}</li>)}</ul> : <p className="peer-empty-line">No appointments booked yet.</p>}
    </section>

    <section className="peer-section" aria-labelledby="peer-waiting-heading">
      <div className="peer-section-heading"><div><h2 id="peer-waiting-heading">Reviews Waiting for You</h2><p>Review a learner’s completed challenge work.</p></div><span>{data.appointmentsToEvaluate?.length || 0} waiting</span></div>
      {data.appointmentsToEvaluate?.length ? <ul className="peer-review-queue">{data.appointmentsToEvaluate.map(appointment => <li key={appointment.id}><ReviewForm appointment={appointment} criteria={data.humanCriteria} busy={busy} submit={values => mutate(`peer-evaluations/appointments/${appointment.id}/complete`, 'POST', values)} /></li>)}</ul> : <p className="peer-empty-line">No peer reviews are waiting for you.</p>}
    </section>

    {slotDialogOpen && <div className="peer-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSlotDialogOpen(false); }}>
      <section className="peer-slot-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="peer-slot-dialog-title" aria-describedby="peer-slot-dialog-copy">
        <header><div><p className="user-eyebrow">YOUR AVAILABILITY</p><h2 id="peer-slot-dialog-title">Open a review slot</h2><p id="peer-slot-dialog-copy">Choose when you can review another learner’s work.</p></div><button className="peer-modal-close" type="button" aria-label="Close slot form" onClick={() => setSlotDialogOpen(false)}><span className="material-symbols-outlined">close</span></button></header>
        <form className="peer-slot-form" onSubmit={createSlot} noValidate>
          <div className="peer-slot-step"><h3><span>1</span>Choose a day</h3>{dayChoices.some(day => day.available) ? <div className="peer-day-options">{dayChoices.map(day => <button key={day.key} type="button" className={`peer-day-option${selectedSlotDay === day.key ? ' is-selected' : ''}`} aria-pressed={selectedSlotDay === day.key} disabled={!day.available} onClick={() => { setSelectedSlotDay(day.key); setSlotStartTime(''); setSlotEndTime(''); setSlotError(''); }}><span>{day.date.toLocaleDateString(undefined, { weekday: 'short' })}</span><b>{day.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</b></button>)}</div> : <p className="peer-no-days">There are no valid 15-minute windows in the next five days.</p>}</div>
          <div className="peer-slot-step"><h3><span>2</span>Choose time</h3><div className="peer-time-fields"><label>Start time<input type="time" step="60" required disabled={!selectedDayDate || !dayChoices.some(day => day.key === selectedSlotDay && day.available)} value={slotStartTime} onChange={event => { setSlotStartTime(event.target.value); setSlotEndTime(''); setSlotError(''); }} /></label><label>End time<select required disabled={!slotStartTime || !endTimeOptions.length} value={slotEndTime} onChange={event => { setSlotEndTime(event.target.value); setSlotError(''); }}><option value="">{slotStartTime ? (endTimeOptions.length ? 'Choose end time' : 'No valid end times') : 'Choose start time first'}</option>{endTimeOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label></div>{startConflicts && <p className="peer-slot-inline-error" role="alert">That start time overlaps an existing slot or booked review.</p>}{slotStartTime && !startConflicts && !endTimeOptions.length && <p className="peer-slot-inline-error" role="status">No valid end time remains in the scheduling window.</p>}</div>
          <div className="peer-slot-step peer-slot-confirm-step"><h3><span>3</span>Confirm</h3><div className="peer-slot-summary"><div><span>Date</span><b>{selectedDayDate ? selectedDayDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) : 'Choose a day'}</b></div><div><span>Time</span><b>{slotStartTime ? new Date(localDateTimeValue(selectedSlotDay, slotStartTime)).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Choose start'}{slotEndTime ? ` – ${new Date(slotEndTime).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}</b></div></div></div>
          {slotError && <p className="peer-slot-error" role="alert">{slotError}</p>}
          <footer><button className="peer-cancel-button" type="button" disabled={busy} onClick={() => setSlotDialogOpen(false)}>Cancel</button><button className="user-button peer-confirm-button" type="submit" disabled={busy || !selectedSlotDay || !slotStartTime || !slotEndTime || startConflicts || !endTimeOptions.some(option => option.value === slotEndTime)}>{busy ? 'Opening…' : 'Open Slot'}</button></footer>
        </form>
      </section>
    </div>}
  </section>;
}

function ReviewForm({
  appointment,
  criteria,
  busy,
  submit
}) {
  return <details className="peer-review-entry"><summary><div className="peer-review-entry-main"><span className="peer-review-icon material-symbols-outlined">rate_review</span><span><strong>{appointment.challenge?.title || 'Challenge review'}</strong><small>{appointment.user?.name || 'Learner'} · {appointment.start_date ? formatDate(appointment.start_date, { dateStyle: 'medium', timeStyle: 'short' }) : 'Ready to review'}</small></span></div><span className="peer-status peer-status-booked">Waiting</span><span className="peer-start-review">Start Review<span className="material-symbols-outlined">arrow_forward</span></span></summary>
  <div className="peer-review-detail"><div className="peer-submission-list">{appointment.review_submissions?.map(item => <div key={item.id}><span className="material-symbols-outlined">description</span><span><b>{item.task?.description || 'Task submission'}</b><small>{item.submission_file_name} · AI score {item.ai_score ?? 'pending'}/100</small></span></div>)}{!appointment.review_submissions?.length && <p>No completed task submissions are attached.</p>}{appointment.google_meet_link && <a className="peer-action-link" href={appointment.google_meet_link} target="_blank" rel="noreferrer">Join Google Meet<span className="material-symbols-outlined">open_in_new</span></a>}</div>
  <form className="user-review-form" onSubmit={e => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values = {
      feedback: form.get('feedback'),
      criteria: criteria.map((_, i) => form.get(`criteria_${i}`) === 'on')
    };
    submit(values);
  }}><p className="peer-form-heading">Your review for {appointment.user?.name || 'this learner'}</p>{criteria?.map((criterion, index) => <label className="user-check" key={index}><input type="checkbox" name={`criteria_${index}`} />{criterion}</label>)}<label>Feedback<textarea name="feedback" minLength="10" maxLength="5000" required /></label><button className="user-button" disabled={busy}>{busy ? 'Submitting…' : 'Submit review'}</button></form></div></details>;
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function localDateTimeValue(day, time) {
  return day && time ? `${day}T${time}` : '';
}

function nextFiveLocalDays(now) {
  return Array.from({ length: 5 }, (_, offset) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset));
}

function getBusyRanges(data) {
  const records = [
    ...(data?.mySlots || []),
    ...(data?.myAppointments || []).filter(item => item.status === 'booked'),
    ...(data?.appointmentsToEvaluate || []).filter(item => item.status === 'booked'),
  ];
  return records.map(item => ({ start: new Date(item.start_date), end: new Date(item.end_date) }))
    .filter(item => !Number.isNaN(item.start.getTime()) && !Number.isNaN(item.end.getTime()) && item.start < item.end)
    .sort((a, b) => a.start - b.start);
}

function intervalOverlaps(start, end, blockedStart, blockedEnd) {
  return start < blockedEnd && end > blockedStart;
}

function hasAvailableSlotOnDay(date, ranges, now, maxDate) {
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  const windowStart = new Date(Math.max(dayStart.getTime(), now.getTime()));
  const windowEnd = new Date(Math.min(dayEnd.getTime(), maxDate.getTime()));
  if (windowEnd.getTime() - windowStart.getTime() < 15 * 60000) return false;

  let cursor = windowStart;
  for (const range of ranges) {
    if (range.end <= cursor || range.start >= windowEnd) continue;
    if (range.start.getTime() - cursor.getTime() >= 15 * 60000) return true;
    if (range.end > cursor) cursor = range.end;
    if (windowEnd.getTime() - cursor.getTime() < 15 * 60000) return false;
  }
  return windowEnd.getTime() - cursor.getTime() >= 15 * 60000;
}

function validEndTimes(start, ranges, maxDate) {
  const options = [];
  for (let minutes = 15; minutes <= 120; minutes += 15) {
    const end = new Date(start.getTime() + minutes * 60000);
    if (end > maxDate) break;
    if (ranges.some(range => intervalOverlaps(start, end, range.start, range.end))) break;
    const nextDay = localDateKey(start) !== localDateKey(end);
    const label = end.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    options.push({ value: `${localDateKey(end)}T${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`, label: `${label}${nextDay ? ' · next day' : ''}` });
  }
  return options;
}
