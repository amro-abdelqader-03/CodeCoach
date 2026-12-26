import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiMessage, storageUrl, userApi } from "../shared/api.js";
import { formatDate } from "../shared/format.js";
import { Alert, Heading, useRequest } from "./UserUi.jsx";
import { useUser } from './UserContext.js';
import './account-pages.css';

export function ProfilePage() {
  const {
    data,
    loading,
    error
  } = useRequest('profile');
  const inventory = useRequest('inventory');
  const { setUser } = useUser();
  const [savedMember, setSavedMember] = useState(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const photoInputRef = useRef(null);
  const member = savedMember || data?.member || {};

  useEffect(() => () => {
    if (photoPreview.startsWith('blob:')) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  if (loading) return <p className="user-content user-muted">Loading profile…</p>;
  const stickers = (inventory.data?.items || []).filter(item => item.type === 'sticker' && item.pivot?.is_equipped);
  const avatar = (inventory.data?.items || []).find(item => item.type === 'avatar' && item.pivot?.is_equipped);
  const memberSince = member.created_at ? formatDate(member.created_at, { month: 'long', year: 'numeric' }) : null;
  const savedPicture = member.profile_pic ? storageUrl(member.profile_pic) : avatar ? storageUrl(avatar.image) : '';

  function beginEditing() {
    setDisplayName(member.name || '');
    setEmail(member.email || '');
    setPhotoFile(null);
    setPhotoPreview('');
    setProfileError('');
    setProfileMessage('');
    setEditing(true);
  }

  function selectPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setProfileError('Choose a PNG, JPG, or WEBP image no larger than 2 MB.');
      setPhotoFile(null);
      setPhotoPreview('');
      event.target.value = '';
      return;
    }
    setProfileError('');
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setProfileError('');
    setProfileMessage('');
    const payload = new FormData();
    payload.append('_method', 'PATCH');
    payload.append('name', displayName.trim());
    payload.append('email', email.trim());
    if (photoFile) payload.append('profile_pic', photoFile);
    try {
      const result = await userApi('profile', { method: 'POST', data: payload });
      setSavedMember(result.member);
      setUser(result.member);
      setProfileMessage(result.message || 'Profile updated.');
      setEditing(false);
      setPhotoFile(null);
      setPhotoPreview('');
    } catch (requestError) {
      setProfileError(apiMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  return <section className="user-content account-page account-profile-page">
    <header className="account-page-heading"><div><p className="user-eyebrow">YOUR ACCOUNT</p><h1>My Profile</h1><p>Your personal identity and account details in SmartCoach.</p></div>{!editing && <button className="user-button user-button--soft" type="button" onClick={beginEditing}><span className="material-symbols-outlined" aria-hidden="true">edit</span>Edit Profile</button>}</header>
    <Alert>{error || inventory.error}</Alert>
    <Alert>{profileError}</Alert>
    <Alert good>{profileMessage}</Alert>

    <section className="account-identity-panel" aria-labelledby="account-identity-title">
      <div className="account-profile-avatar-wrap"><div className="account-identity-avatar user-avatar user-avatar--large">{photoPreview || savedPicture ? <img src={photoPreview || savedPicture} alt={`${member.name || 'Your'} profile`} /> : String(member.name || 'U').slice(0, 1).toUpperCase()}</div>{editing && <><button className="account-photo-button" type="button" disabled={saving} onClick={() => photoInputRef.current?.click()}><span className="material-symbols-outlined" aria-hidden="true">photo_camera</span>{member.profile_pic || photoFile ? 'Change photo' : 'Upload photo'}</button><input ref={photoInputRef} className="account-photo-input" type="file" accept="image/png,image/jpeg,image/webp" disabled={saving} onChange={selectPhoto} /></>}</div>
      <div className="account-identity-copy"><p className="account-kicker">SMARTCOACH MEMBER</p><h2 id="account-identity-title">{member.name || 'Learner'}</h2><p>{member.email || 'Email unavailable'}</p><span className="account-plan-chip">{member.plan || 'free'} plan</span></div>
      <span className="material-symbols-outlined account-identity-mark" aria-hidden="true">person</span>
    </section>

    <div className="account-profile-grid">
      <section className="account-detail-panel" aria-labelledby="account-details-title">
        <div className="account-panel-heading"><span className="material-symbols-outlined" aria-hidden="true">badge</span><div><h2 id="account-details-title">Personal information</h2><p>{editing ? 'Update your SmartCoach account details.' : 'Your registered SmartCoach information.'}</p></div></div>
        {editing ? <form className="account-profile-form" onSubmit={saveProfile}>
          <label>Display name<input type="text" value={displayName} onChange={event => setDisplayName(event.target.value)} maxLength="255" required autoComplete="name" /></label>
          <label>Email address<input type="email" value={email} onChange={event => setEmail(event.target.value)} maxLength="255" required autoComplete="email" /></label>
          <p className="account-form-hint">Photo uploads support PNG, JPG, or WEBP up to 2 MB.</p>
          <div className="account-form-actions"><button className="user-button user-button--soft" type="button" disabled={saving} onClick={() => { setEditing(false); setPhotoFile(null); setPhotoPreview(''); setProfileError(''); }}>Cancel</button><button className="user-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button></div>
        </form> : <dl className="account-detail-list">
          <div><dt>Display name</dt><dd>{member.name || '—'}</dd></div>
          <div><dt>Email address</dt><dd>{member.email || '—'}</dd></div>
          <div><dt>Plan</dt><dd>{member.plan || 'free'}</dd></div>
          {memberSince && <div><dt>Member since</dt><dd>{memberSince}</dd></div>}
        </dl>}
      </section>

      <section className="account-detail-panel account-appearance-panel" aria-labelledby="account-appearance-title">
        <div className="account-panel-heading"><span className="material-symbols-outlined" aria-hidden="true">palette</span><div><h2 id="account-appearance-title">Your look</h2><p>Items currently equipped from your collection.</p></div></div>
        {avatar || stickers.length ? <div className="account-equipped-items">{avatar && <div className="account-equipped-avatar"><img src={storageUrl(avatar.image)} alt="" /><span>{avatar.name}</span><small>Avatar</small></div>}{stickers.map(sticker => <div className="account-equipped-sticker" key={sticker.id}><img src={storageUrl(sticker.image)} alt="" /><span>{sticker.name}</span><small>Sticker</small></div>)}</div> : <p className="account-empty-appearance">No avatar or stickers equipped yet. Items you equip from the shop will appear here.</p>}
        <Link className="account-subtle-link" to="/shop">Visit rewards shop<span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span></Link>
      </section>
    </div>

    <ActivityCalendar activity={data?.activityCalendar} />
    <div className="account-profile-footer"><span>Learning stats live on your Progress page.</span><Link className="user-button user-button--soft" to="/progress">View progress</Link></div>
  </section>;
}

function ActivityCalendar({ activity }) {
  const start = parseDateOnly(activity?.start_date);
  const end = parseDateOnly(activity?.end_date);
  if (!start || !end) return null;

  const gridStart = new Date(start);
  gridStart.setDate(gridStart.getDate() - gridStart.getDay());
  const gridEnd = new Date(end);
  gridEnd.setDate(gridEnd.getDate() + (6 - gridEnd.getDay()));
  const weeks = [];
  for (let weekStart = new Date(gridStart); weekStart <= gridEnd; weekStart.setDate(weekStart.getDate() + 7)) {
    const week = Array.from({ length: 7 }, (_, dayOffset) => {
      const date = new Date(weekStart);
      date.setDate(date.getDate() + dayOffset);
      return date;
    });
    weeks.push(week);
  }
  const activityDays = activity?.days || {};
  const monthLabels = weeks.map((week, index) => ({ index, month: week.find(date => date.getDate() === 1) })).filter(item => item.month);
  const dayCells = weeks.flatMap(week => week.map(date => {
    const key = localDateKey(date);
    const inside = date >= start && date <= end;
    const counts = inside ? activityDays[key] || {} : {};
    const total = inside ? Number(counts.completed_tasks || 0) + Number(counts.ai_evaluations || 0) + Number(counts.peer_reviews || 0) : 0;
    const intensity = total === 0 ? 0 : total === 1 ? 1 : total === 2 ? 2 : total <= 4 ? 3 : 4;
    const breakdown = [
      counts.completed_tasks ? `${counts.completed_tasks} completed task${counts.completed_tasks === 1 ? '' : 's'}` : '',
      counts.ai_evaluations ? `${counts.ai_evaluations} AI evaluation${counts.ai_evaluations === 1 ? '' : 's'}` : '',
      counts.peer_reviews ? `${counts.peer_reviews} peer review${counts.peer_reviews === 1 ? '' : 's'}` : '',
    ].filter(Boolean).join(', ');
    const title = inside ? `${date.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}: ${total} recorded activit${total === 1 ? 'y' : 'ies'}${breakdown ? ` (${breakdown})` : ''}` : '';
    return { key, inside, total, intensity, title };
  }));

  return <section className="account-activity-panel" aria-labelledby="account-activity-title">
    <div className="account-activity-heading"><div><p className="account-kicker">YOUR LEARNING YEAR</p><h2 id="account-activity-title">Activity</h2><p>Your learning activity throughout the year.</p></div><div className="account-activity-summary"><div><b>{Number(activity.total || 0).toLocaleString()}</b><span>activities</span></div><div><b>{Number(activity.current_streak || 0)}</b><span>day current streak</span></div><div><b>{Number(activity.longest_streak || 0)}</b><span>day longest streak</span></div></div></div>
    <div className="account-calendar-scroll" tabIndex="0" aria-label="Scrollable 12-month activity calendar">
      <div className="account-calendar" style={{ '--activity-weeks': weeks.length }}>
        <div className="account-calendar-months" aria-hidden="true"><span />{monthLabels.map(({ index, month }) => <span key={`${index}-${month.getMonth()}`} style={{ gridColumn: index + 2 }}>{month.toLocaleDateString(undefined, { month: 'short' })}</span>)}</div>
        <div className="account-calendar-body"><div className="account-calendar-weekdays" aria-hidden="true">{['Sun', '', 'Tue', '', 'Thu', '', 'Sat'].map((label, index) => <span key={index}>{label}</span>)}</div><div className="account-calendar-grid">{dayCells.map(day => day.inside ? <span key={day.key} className={`account-calendar-day level-${day.intensity}`} title={day.title} aria-label={day.title} /> : <span key={day.key} className="account-calendar-day is-outside" aria-hidden="true" />)}</div></div>
      </div>
    </div>
    <div className="account-calendar-footer"><span>Less</span><i className="account-calendar-day level-0" /><i className="account-calendar-day level-1" /><i className="account-calendar-day level-2" /><i className="account-calendar-day level-3" /><i className="account-calendar-day level-4" /><span>More</span><small>Activity includes completed tasks, AI evaluations, and peer reviews you completed.</small></div>
  </section>;
}

function parseDateOnly(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function ProgressPage() {
  const {
    data,
    loading,
    error
  } = useRequest('progress');
  if (loading) return <p className="user-content user-muted">Loading progress…</p>;
  const member = data?.member || {};
  const level = Number(member.level || 1);
  const xp = Number(member.xp || 0);
  const nextLevelXp = level * 100;
  const levelStart = (level - 1) * 100;
  const levelProgress = Math.max(0, Math.min(100, ((xp - levelStart) / 100) * 100));
  const completedTasks = Number(data?.completedTasks || 0);
  const aiPasses = Number(data?.aiPasses || 0);
  const passingReviews = Number(data?.passingHumanEvaluations || 0);
  const passedChallenges = Number(data?.passedChallenges || 0);
  const milestones = [
    { label: 'First task completed', value: completedTasks, icon: 'task_alt' },
    { label: 'First AI pass', value: aiPasses, icon: 'psychology' },
    { label: 'First peer pass', value: passingReviews, icon: 'reviews' },
    { label: 'First challenge passed', value: passedChallenges, icon: 'emoji_events' },
  ];
  const activities = [
    ...(data?.recentSubmissions || []).map(item => ({
      id: `submission-${item.id}`,
      kind: 'ai',
      date: item.ai_xp_awarded_at || item.ai_evaluated_at || item.task_completed_at || item.created_at,
      title: item.challenge?.title || 'Challenge task',
      detail: item.task?.description || 'Task submitted for AI evaluation',
      result: item.ai_score !== null && item.ai_score !== undefined ? `AI score ${item.ai_score}/100` : (item.status || 'Submitted'),
      xp: item.ai_xp_awarded_at ? '+10 XP' : '',
      href: `/ai-evaluation/${item.id}`,
    })),
    ...(data?.recentReviews || []).map(item => ({
      id: `review-${item.id}`,
      kind: 'peer',
      date: item.completed_at || item.updated_at || item.start_date,
      title: item.challenge?.title || 'Challenge review',
      detail: `Peer evaluation${item.evaluator?.name ? ` · ${item.evaluator.name}` : ''}`,
      result: `${item.human_score ?? '—'}/100`,
      xp: '',
      href: null,
    })),
  ].filter(item => item.date).sort((a, b) => new Date(b.date) - new Date(a.date));

  return <section className="user-content account-page progress-page">
    <header className="account-page-heading progress-page-heading"><div><p className="user-eyebrow">LEARNING JOURNEY</p><h1>Your Progress</h1><p>See how your practice, evaluations, and challenge work are adding up.</p></div><Link className="user-button user-button--soft" to="/shop">Explore rewards</Link></header>
    <Alert>{error}</Alert>

    <section className="progress-level-panel" aria-labelledby="progress-level-title">
      <div className="progress-level-emblem"><span className="material-symbols-outlined" aria-hidden="true">military_tech</span><small>LEVEL</small><b>{level}</b></div>
      <div className="progress-level-main"><div className="progress-level-topline"><div><p className="account-kicker">CURRENT LEVEL</p><h2 id="progress-level-title">Level {level}</h2></div><strong>{xp.toLocaleString()} <span>XP</span></strong></div>
        <div className="progress-level-track" role="progressbar" aria-label={`Progress to level ${level + 1}`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(levelProgress)}><span style={{ width: `${levelProgress}%` }} /></div>
        <div className="progress-level-caption"><span>{Math.max(0, xp - levelStart)} XP this level</span><b>{Math.max(0, nextLevelXp - xp)} XP to Level {level + 1}</b></div>
      </div>
    </section>

    <section className="progress-performance" aria-label="Learning performance">
      <article><span className="material-symbols-outlined" aria-hidden="true">checklist</span><div><b>{completedTasks}</b><small>Tasks completed</small></div></article>
      <article><span className="material-symbols-outlined" aria-hidden="true">psychology</span><div><b>{aiPasses}</b><small>AI passes</small></div></article>
      <article><span className="material-symbols-outlined" aria-hidden="true">rate_review</span><div><b>{passingReviews}</b><small>Passing peer reviews</small></div></article>
      <article><span className="material-symbols-outlined" aria-hidden="true">workspace_premium</span><div><b>{passedChallenges}</b><small>Challenges passed</small></div></article>
    </section>

    <div className="progress-content-grid">
      <section className="progress-section progress-milestones" aria-labelledby="progress-milestones-title">
        <div className="progress-section-heading"><div><p className="account-kicker">MILESTONES</p><h2 id="progress-milestones-title">Steps you’ve reached</h2></div><span>{milestones.filter(item => item.value > 0).length} / {milestones.length}</span></div>
        <div className="progress-milestone-list">{milestones.map(item => { const reached = item.value > 0; return <article className={`progress-milestone${reached ? ' is-reached' : ''}`} key={item.label}><span className="material-symbols-outlined" aria-hidden="true">{reached ? item.icon : 'radio_button_unchecked'}</span><div><b>{item.label}</b><small>{reached ? `${item.value} recorded` : 'Still ahead'}</small></div><span className="progress-milestone-state">{reached ? 'Reached' : 'Next'}</span></article>; })}</div>
      </section>

      <section className="progress-section progress-activity" aria-labelledby="progress-activity-title">
        <div className="progress-section-heading"><div><p className="account-kicker">RECENT ACTIVITY</p><h2 id="progress-activity-title">Your learning timeline</h2></div><span>{activities.length} recent</span></div>
        {activities.length ? <ol className="progress-activity-list">{activities.map(item => <li className={`progress-activity-item is-${item.kind}`} key={item.id}><span className="progress-activity-marker material-symbols-outlined" aria-hidden="true">{item.kind === 'ai' ? 'psychology' : 'rate_review'}</span><div className="progress-activity-body"><div className="progress-activity-meta"><b>{item.kind === 'ai' ? 'AI evaluation' : 'Peer review'}</b><time dateTime={item.date}>{formatDate(item.date, { dateStyle: 'medium' })}</time></div><strong>{item.title}</strong><p>{item.detail}</p><div className="progress-activity-result"><span>{item.result}</span>{item.xp && <b>{item.xp}</b>}{item.href && <Link to={item.href}>Details<span className="material-symbols-outlined" aria-hidden="true">arrow_forward</span></Link>}</div></div></li>)}</ol> : <p className="progress-empty">Your task evaluations and completed peer reviews will build a timeline here.</p>}
      </section>
    </div>
  </section>;
}

export function ShopPage() {
  const [data, setData] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function reload() {
    const [shop, owned] = await Promise.all([userApi('shop'), userApi('inventory')]);
    setData(shop);
    setInventory(owned.items || []);
  }
  useEffect(() => { reload().catch(e => setError(apiMessage(e))).finally(() => setLoading(false)); }, []);
  async function action(item, method) {
    setError(''); setMessage('');
    try {
      const result = await userApi(method === 'purchase' ? `shop-items/${item.id}/purchase` : `inventory/${item.id}/equip`, { method: 'POST' });
      setMessage(result.message || 'Done.');
      await reload();
      if (method === 'equip') window.dispatchEvent(new Event('user:inventory-changed'));
    } catch (e) { setError(apiMessage(e)); }
  }
  const items = data?.items?.data || [];
  const ownedIds = new Set(inventory.map(item => Number(item.id)));
  return <section className="user-content"><Heading eyebrow="Spend your rewards" title="Rewards shop" copy="Explore items available for coins or XP." /><Alert>{error}</Alert><Alert good>{message}</Alert>{loading ? <p className="user-muted">Loading rewards…</p> : <div className="user-challenge-grid">{items.map(item => {
    const owned = ownedIds.has(Number(item.id));
    const equipped = Boolean(inventory.find(ownedItem => Number(ownedItem.id) === Number(item.id))?.pivot?.is_equipped);
    return <article className="user-challenge-card" key={item.id}><div className="user-challenge-image">{item.image && <img src={storageUrl(item.image)} alt={item.name} />}</div><div className="user-challenge-card__body"><p className="user-eyebrow">{item.type}</p><h3>{item.name}</h3><p>{item.description || 'A reward for your Smart Coach journey.'}</p><p><strong>{item.price} {String(item.currency).toUpperCase()}</strong></p>{owned ? <><p>{equipped ? 'Equipped' : 'Owned'}</p>{!equipped && <button className="user-button user-button--soft" onClick={() => action(item, 'equip')}>Apply / equip</button>}</> : <button className="user-button" onClick={() => action(item, 'purchase')}>Purchase</button>}</div></article>;
  })}</div>}{!loading && !items.length && <p className="user-card">There are no rewards available right now.</p>}<section className="user-card"><h2>Your collection</h2>{inventory.length ? inventory.map(item => <p className="user-list-row" key={item.id}><span>{item.name} · {item.type} {item.pivot?.is_equipped ? '· equipped' : ''}</span></p>) : <p className="user-muted">Items you purchase will appear here.</p>}</section></section>;
}
