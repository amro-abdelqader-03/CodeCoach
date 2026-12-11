import { Link } from "react-router-dom";
import { storageUrl } from "../shared/api.js";
import { Alert, Heading, useRequest } from "./UserUi.jsx";

export function ProfilePage() {
  const {
    data,
    loading,
    error
  } = useRequest('profile');
  if (loading) return <p className="user-content user-muted">Loading profile…</p>;
  const member = data?.member || {};
  return <section className="user-content"><Heading eyebrow="Your account" title="My profile" copy="Your learning journey and contribution to the Smart Coach community." /><Alert>{error}</Alert><div className="user-profile"><div className="user-avatar user-avatar--large">{String(member.name || 'U').slice(0, 1).toUpperCase()}</div><div><h2>{member.name}</h2><p>{member.email}</p><p>{member.plan || 'free'} plan · Level {member.level} · {member.xp} XP</p></div></div><div className="user-stats"><Stat label="Coins" value={member.coins} /><Stat label="Evaluation points" value={`${member.available_evaluation_points ?? member.evaluation_points} available`} /><Stat label="Challenges created" value={data.challengeCount} /><Stat label="Published" value={data.publishedChallengeCount} /><Stat label="Reviews given" value={data.reviewsGiven} /><Stat label="Reviews received" value={data.reviewsReceived} /></div><p><Link className="user-inline-link" to="/progress">View learning progress →</Link></p></section>;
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
  return <section className="user-content"><Heading eyebrow="Learning journey" title="Your progress" copy="Track your practice, feedback, and rewards over time." action={<Link className="user-button user-button--soft" to="/shop">Open rewards shop</Link>} /><Alert>{error}</Alert><div className="user-stats"><Stat label="Level" value={member.level} /><Stat label="Experience" value={`${member.xp || 0} XP`} /><Stat label="Coins" value={member.coins} /><Stat label="Tasks completed" value={data.completedTasks} /><Stat label="AI passes" value={data.aiPasses} /><Stat label="Passing peer reviews" value={data.passingHumanEvaluations} /><Stat label="Challenges passed" value={data.passedChallenges} /><Stat label="Reviews given" value={data.reviewsGiven} /></div><div className="user-two-col"><section className="user-card"><h2>Recent AI feedback</h2>{data.recentSubmissions?.map(item => <p className="user-list-row" key={item.id}><span>{item.challenge?.title} · {item.task?.description}</span><Link to={`/ai-evaluation/${item.id}`}>{item.ai_score ?? item.status}</Link></p>)}{!data.recentSubmissions?.length && <p className="user-muted">Submit a challenge task to see feedback here.</p>}</section><section className="user-card"><h2>Recent peer reviews</h2>{data.recentReviews?.map(item => <p className="user-list-row" key={item.id}><span>{item.challenge?.title || 'Challenge review'}</span><strong>{item.human_score}/100</strong></p>)}{!data.recentReviews?.length && <p className="user-muted">Completed reviews will appear here.</p>}</section></div></section>;
}

export function ShopPage() {
  const {
    data,
    loading,
    error
  } = useRequest('shop');
  const items = data?.items?.data || [];
  return <section className="user-content"><Heading eyebrow="Spend your rewards" title="Rewards shop" copy="Explore items available for coins or XP." /><Alert>{error}</Alert>{loading ? <p className="user-muted">Loading rewards…</p> : <div className="user-challenge-grid">{items.map(item => <article className="user-challenge-card" key={item.id}><div className="user-challenge-image">{item.image && <img src={storageUrl(item.image)} alt={item.name} />}</div><div className="user-challenge-card__body"><p className="user-eyebrow">{item.type}</p><h3>{item.name}</h3><p>{item.price} {item.currency}</p></div></article>)}</div>}{!loading && !items.length && <p className="user-card">There are no rewards available right now.</p>}</section>;
}
