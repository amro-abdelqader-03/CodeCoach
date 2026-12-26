import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiMessage, storageUrl, userApi } from "../shared/api.js";
import { Alert, Heading, useRequest } from "./UserUi.jsx";

export function ProfilePage() {
  const {
    data,
    loading,
    error
  } = useRequest('profile');
  const inventory = useRequest('inventory');
  if (loading) return <p className="user-content user-muted">Loading profile…</p>;
  const member = data?.member || {};
  const stickers = (inventory.data?.items || []).filter(item => item.type === 'sticker' && item.pivot?.is_equipped);
  const avatar = (inventory.data?.items || []).find(item => item.type === 'avatar' && item.pivot?.is_equipped);
  return <section className="user-content"><Heading eyebrow="Your account" title="My profile" copy="Your learning journey and contribution to the Smart Coach community." /><Alert>{error || inventory.error}</Alert><div className="user-profile"><div className="user-avatar user-avatar--large">{avatar ? <img src={storageUrl(avatar.image)} alt={`${avatar.name} avatar`} /> : String(member.name || 'U').slice(0, 1).toUpperCase()}</div><div className="user-profile-copy"><h2>{member.name}</h2><p>{member.email}</p><p>{member.plan || 'free'} plan · Level {member.level} · {member.xp} XP</p><div className="user-sticker-row">{stickers.map(sticker => <img key={sticker.id} src={storageUrl(sticker.image)} alt={sticker.name} title={sticker.name} />)}</div></div></div><div className="user-stats"><Stat label="Coins" value={member.coins} /><Stat label="Evaluation points" value={`${member.available_evaluation_points ?? member.evaluation_points} available`} /><Stat label="Challenges created" value={data.challengeCount} /><Stat label="Published" value={data.publishedChallengeCount} /><Stat label="Reviews given" value={data.reviewsGiven} /><Stat label="Reviews received" value={data.reviewsReceived} /></div><p><Link className="user-inline-link" to="/progress">View learning progress →</Link></p></section>;
}

function Stat({
  label,
  value
}) {
  return <article className="user-stat"><span>{label}</span><strong>{value ?? 0}</strong></article>;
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
  const levelGoal = level * 100;
  const levelStart = (level - 1) * 100;
  const levelProgress = Math.max(0, Math.min(100, ((xp - levelStart) / Math.max(1, levelGoal - levelStart)) * 100));
  return <section className="user-content"><Heading eyebrow="Learning journey" title="Your progress" copy="Track your practice, feedback, and rewards over time." action={<Link className="user-button user-button--soft" to="/shop">Open rewards shop</Link>} /><Alert>{error}</Alert><section className="user-level-card"><div><p className="user-eyebrow">Current level</p><h2>Level {level}</h2></div><strong>{xp} XP</strong><div className="user-level-track"><span style={{ width: `${levelProgress}%` }} /></div><p>{Math.max(0, levelGoal - xp)} XP to Level {level + 1}</p></section><div className="user-stats"><Stat label="Level" value={level} /><Stat label="Experience" value={`${xp} XP`} /><Stat label="Coins" value={member.coins} /><Stat label="Tasks completed" value={data.completedTasks} /><Stat label="AI passes" value={data.aiPasses} /><Stat label="Passing peer reviews" value={data.passingHumanEvaluations} /><Stat label="Challenges passed" value={data.passedChallenges} /><Stat label="Reviews given" value={data.reviewsGiven} /></div><div className="user-two-col"><section className="user-card"><h2>Recent AI feedback</h2>{data.recentSubmissions?.map(item => <p className="user-list-row" key={item.id}><span>{item.challenge?.title} · {item.task?.description}</span><Link to={`/ai-evaluation/${item.id}`}>{item.ai_score ?? item.status}</Link></p>)}{!data.recentSubmissions?.length && <p className="user-muted">Submit a challenge task to see feedback here.</p>}</section><section className="user-card"><h2>Recent peer reviews</h2>{data.recentReviews?.map(item => <p className="user-list-row" key={item.id}><span>{item.challenge?.title || 'Challenge review'}</span><strong>{item.human_score}/100</strong></p>)}{!data.recentReviews?.length && <p className="user-muted">Completed reviews will appear here.</p>}</section></div></section>;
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
