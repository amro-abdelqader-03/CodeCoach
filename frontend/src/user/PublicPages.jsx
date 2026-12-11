import { Link } from 'react-router-dom';
import { Alert, ChallengeCard, Heading, useRequest } from './UserUi.jsx';

export function HomePage() {
  const { data, loading, error } = useRequest('challenges');
  const challenges = data?.challenges?.data || data?.challenges || [];

  return <>
    <section className="user-hero">
      <div>
        <p className="user-pill">✦ AI powered frontend learning</p>
        <h1>Build websites.<br /><span>Master frontend.</span></h1>
        <p>Turn any website into a coding challenge, get helpful AI feedback, and grow your frontend skills with a community of builders.</p>
        <div className="user-hero__actions">
          <Link className="user-button" to="/challenges">Explore challenges <span>→</span></Link>
          <a className="user-button user-button--soft" href="#how-it-works">How it works</a>
        </div>
        <div className="user-proof">
          <span>01 &nbsp; Choose a challenge</span>
          <span>02 &nbsp; Build and submit</span>
          <span>03 &nbsp; Learn from feedback</span>
        </div>
      </div>
      <div className="user-hero-card">
        <div className="user-window"><i></i><i></i><i></i><span>smartcoach · learning path</span></div>
        <div className="user-code">
          <p><b>01</b> &nbsp; Pick a real website to recreate</p>
          <p><b>02</b> &nbsp; Build it in small steps</p>
          <p><b>03</b> &nbsp; Get AI and peer reviews</p>
          <p><b>04</b> &nbsp; Earn XP and keep improving</p>
        </div>
        <div className="user-progress">
          <span>YOUR NEXT LEVEL</span><strong>Frontend Builder</strong>
          <div><i /></div><small>Keep practicing to unlock more</small>
        </div>
      </div>
    </section>

    <section className="user-section" id="challenges">
      <div className="user-section-heading">
        <div><p className="user-eyebrow">Start learning</p><h2>Choose your first challenge</h2><p>Build real interfaces and get feedback on each task.</p></div>
        <Link className="user-inline-link" to="/challenges">Browse all challenges →</Link>
      </div>
      {error && <Alert>{error}</Alert>}
      {loading ? <p className="user-muted">Loading challenges…</p> : challenges.length > 0
        ? <div className="user-challenge-grid">{challenges.slice(0, 3).map((challenge) => <ChallengeCard key={challenge.id} challenge={challenge} />)}</div>
        : <div className="user-feature-grid">
          <article className="user-feature"><span>01</span><h3>Practice by building</h3><p>Break a frontend challenge into clear, achievable tasks.</p></article>
          <article className="user-feature"><span>02</span><h3>Get thoughtful feedback</h3><p>Use AI review and peer evaluations to spot your next step.</p></article>
          <article className="user-feature"><span>03</span><h3>See your progress</h3><p>Earn experience, build consistency, and share your work.</p></article>
        </div>}
    </section>

    <section className="user-section" id="how-it-works">
      <div className="user-section-heading"><div><p className="user-eyebrow">A clear learning loop</p><h2>Learn by making real things</h2></div><Link className="user-inline-link" to="/how-it-works">See how it works →</Link></div>
      <div className="user-feature-grid">
        <article className="user-feature"><span>01</span><h3>Choose a website</h3><p>Pick a published challenge or bring a public website you want to rebuild.</p></article>
        <article className="user-feature"><span>02</span><h3>Build the challenge</h3><p>Work through three focused tasks and submit your source file for each one.</p></article>
        <article className="user-feature"><span>03</span><h3>Get evaluated</h3><p>Review AI feedback, then exchange peer reviews with other learners.</p></article>
      </div>
    </section>

    <section className="user-section" id="gamification">
      <div className="user-section-heading"><div><p className="user-eyebrow">Progress you can see</p><h2>Build skills, earn rewards</h2><p>Keep track of your work and make your learning milestones visible.</p></div><Link className="user-inline-link" to="/progress">View your progress →</Link></div>
      <div className="user-feature-grid">
        <article className="user-feature"><span>XP</span><h3>Earn experience</h3><p>Passing an AI review on a task earns XP and records your progress.</p></article>
        <article className="user-feature"><span>↗</span><h3>Grow your portfolio</h3><p>Complete projects and publish your own challenge for the community.</p></article>
        <article className="user-feature"><span>★</span><h3>Unlock rewards</h3><p>Earn coins for passing challenge reviews and explore the rewards shop.</p></article>
      </div>
    </section>

    <section className="user-cta" id="ai-coach">
      <p className="user-eyebrow">Your learning assistant</p>
      <h2>Ask questions and keep moving forward.</h2>
      <p>Talk through frontend concepts, debugging, responsive layouts, and your challenge work with the AI Coach.</p>
      <Link className="user-button" to="/ai-evaluation">Meet the AI Coach →</Link>
    </section>
    <section className="user-cta">
      <p className="user-eyebrow">Ready when you are</p>
      <h2>Your next project can teach you something new.</h2>
      <Link className="user-button" to="/register">Create your free account →</Link>
    </section>
  </>;
}

export function HowItWorksPage() {
  const steps = [
    ['01', 'Choose a challenge', 'Pick a published project or create one from a website you want to rebuild.'],
    ['02', 'Build one task at a time', 'Upload your source file for each task. Tasks unlock in order so you can focus.'],
    ['03', 'Get AI feedback', 'A local AI model reviews your code and gives you a score, strengths, and suggestions.'],
    ['04', 'Review with peers', 'Exchange evaluation points with another learner and get a challenge wide review.'],
    ['05', 'Grow your skills', 'Track XP, coins, completed tasks, and the work you have shared.'],
  ];

  return <section className="user-content">
    <Heading eyebrow="Your learning path" title="How Smart Coach works" copy="Practice frontend development through real projects, helpful reviews, and steady progress." />
    <div className="user-feature-grid user-steps">{steps.map(([number, title, copy]) => <article className="user-feature" key={number}><span>{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div>
    <Link className="user-button" to="/challenges">Find a challenge →</Link>
  </section>;
}
