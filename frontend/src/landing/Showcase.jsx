import { Fragment, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BrowserBar, Icon, SitePreview } from './Visuals.jsx';

const stages = [
  ['upload', 'Submit a Design', 'Add a public website URL or reference screenshots to start your own challenge.', 'Reference added', 'Website URL or screenshot'],
  ['spark', 'AI Task Generation', 'AI drafts three actionable tasks from your reference. Review and edit the draft before saving.', 'Draft generated', '3 ordered tasks'],
  ['code', 'Build & Earn XP', 'Build each task in order and submit your source file. Passing an AI review earns 10 XP per task.', 'Task completed', '+10 XP earned'],
  ['target', 'AI Evaluation', 'Receive an AI score, strengths and suggestions for your submitted implementation.', 'AI feedback ready', 'Passing score: 80 / 100'],
  ['users', 'Peer Evaluation', 'Arrange three human reviews. Each review must score at least 80 to count toward publication.', 'Peer reviews complete', '3 passing reviews'],
  ['globe', 'Publish Challenge', 'Once all tasks and three passing reviews are complete, publish your challenge to the community.', 'Challenge published', 'Available to learners'],
];

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  return reduced;
}

function useInView(ref, once = true) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting && once) observer.disconnect();
    }, { threshold: 0.12 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, once]);
  return visible;
}

function Reveal({ children, className = '' }) {
  const ref = useRef(null);
  const visible = useInView(ref);
  return <div ref={ref} className={`sc-reveal ${visible ? 'is-visible' : ''} ${className}`}>{children}</div>;
}

function SectionHeading({ number, label, title, children }) {
  return <div className="sc-section-heading">
    <p className="sc-kicker"><span>{number}</span><i />{label}</p>
    <h2>{title}</h2>
    {children && <p className="sc-section-copy">{children}</p>}
  </div>;
}

function Hero() {
  const art = useRef(null);
  const frame = useRef(0);
  const reduced = useReducedMotion();
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  function move(event) {
    if (reduced || event.pointerType !== 'mouse' || !art.current) return;
    const rect = art.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 10;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      art.current?.style.setProperty('--mx', `${x}px`);
      art.current?.style.setProperty('--my', `${y}px`);
    });
  }
  function reset() {
    cancelAnimationFrame(frame.current);
    art.current?.style.setProperty('--mx', '0px');
    art.current?.style.setProperty('--my', '0px');
  }
  return <section className="sc-hero">
    <div className="sc-container sc-hero-grid">
      <div className="sc-hero-copy">
        <p className="sc-hero-tag"><span className="sc-live-dot" /> AI-powered learning platform</p>
        <h1>Learn. Build.<br />Challenge. <span>Level Up.</span></h1>
        <p className="sc-hero-subtitle">Turn every design into an opportunity to grow.</p>
        <p className="sc-hero-description">Transform website designs into practical challenges, build your skills, and level up with AI and peer feedback.</p>
        <div className="sc-hero-actions">
          <Link className="sc-button sc-button-primary" to="/challenges">Start Your Journey <Icon name="arrow" size={18} /></Link>
          <a className="sc-button sc-button-outline" href="#journey"><Icon name="play" size={16} /> Explore How It Works</a>
        </div>
      </div>
      <div className="sc-hero-art" ref={art} onPointerMove={move} onPointerLeave={reset} aria-label="Illustrative SmartCoach workspace">
        <div className="sc-art-grid" aria-hidden="true" />
        <div className="sc-orbit sc-orbit-one" /><div className="sc-orbit sc-orbit-two" />
        <div className="sc-art-coordinate"><span /> WORKSPACE / 01</div>
        <div className="sc-workspace">
          <div className="sc-workspace-header"><span className="sc-workspace-title"><Icon name="layers" size={16} /> Challenge workspace</span><span className="sc-workspace-live"><i /> Preview</span></div>
          <div className="sc-workspace-content">
            <div className="sc-workspace-label"><span>DESIGN REFERENCE</span><Icon name="scan" size={14} /></div>
            <div className="sc-browser"><BrowserBar /><SitePreview id="hero-site" /></div>
            <div className="sc-workspace-foot"><span><i /> Reference loaded</span><Icon name="check" size={15} /></div>
          </div>
        </div>
        <div className="sc-float-task"><span className="sc-float-icon"><Icon name="check" size={19} /></span><span><small>Task complete</small><strong>Build hero section</strong></span></div>
        <div className="sc-float-xp"><Icon name="bolt" size={19} /><strong>+10 XP</strong></div>
        <div className="sc-art-caption"><span className="sc-live-dot" /> SMARTCOACH WORKSPACE</div>
      </div>
    </div>
    <div className="sc-container sc-hero-bottom"><span><i /> PRODUCT OVERVIEW</span><a href="#journey">Scroll to explore <span>↓</span></a></div>
  </section>;
}

function Journey() {
  const [active, setActive] = useState(0);
  const ref = useRef(null);
  const list = useRef(null);
  const visible = useInView(ref);
  const [icon, title, description, status, detail] = stages[active];
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!list.current || window.matchMedia('(max-width: 800px)').matches) return;
      const bounds = list.current.getBoundingClientRect();
      const marker = window.innerHeight * 0.45;
      if (bounds.top > marker || bounds.bottom < marker) return;
      setActive(Math.min(5, Math.floor(((marker - bounds.top) / bounds.height) * 6)));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, []);
  const detailPanel = (mobile = false) => <div className={`sc-stage-detail ${mobile ? 'sc-detail-mobile' : 'sc-detail-desktop'}`} key={active}>
    <div className="sc-detail-art" aria-hidden="true"><i /><i /><i /></div>
    <div className="sc-detail-top"><span>STAGE {String(active + 1).padStart(2, '0')} / 06</span><Icon name="layers" size={16} /></div>
    <div className="sc-detail-content"><div className="sc-detail-icon"><Icon name={icon} size={34} /></div><h3>{title}</h3><p>{description}</p></div>
    <div className="sc-detail-status"><span><Icon name="check" size={15} /> {status}</span><strong>{detail}</strong></div>
    <div className="sc-detail-steps" aria-hidden="true">{stages.map((stage, index) => <i key={stage[1]} className={index <= active ? 'is-filled' : ''} />)}</div>
  </div>;
  return <section id="journey" className="sc-section sc-journey">
    <div className="sc-container">
      <Reveal><SectionHeading number="01" label="The learning loop" title="Your Learning Journey">From the first reference to a published challenge, every step has a purpose.</SectionHeading></Reveal>
      <div className={`sc-journey-layout ${visible ? 'is-visible' : ''}`} ref={ref}>
        <div className="sc-stage-list" ref={list} aria-label="Learning journey stages">
          {stages.map(([stageIcon, stageTitle], index) => <Fragment key={stageTitle}><button type="button" className={`sc-stage ${active === index ? 'is-active' : ''}`} aria-pressed={active === index} onClick={() => setActive(index)}>
            <span className="sc-stage-number">{String(index + 1).padStart(2, '0')}</span><span className="sc-stage-name"><Icon name={stageIcon} size={18} />{stageTitle}</span><Icon name="arrow" size={16} className="sc-stage-arrow" />
          </button>{active === index && detailPanel(true)}</Fragment>)}
        </div>
        {detailPanel()}
      </div>
    </div>
  </section>;
}

const tasks = [
  ['Create Navigation Bar', 'Structure the site navigation', '100 XP'],
  ['Build Hero Section', 'Recreate the main visual hierarchy', '150 XP'],
  ['Make It Responsive', 'Adapt the layout to smaller screens', '200 XP'],
];

function Demo() {
  const ref = useRef(null);
  const visible = useInView(ref, false);
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!visible || !playing || reduced) return undefined;
    const timer = window.setInterval(() => setStep(s => (s + 1) % 4), 2600);
    return () => window.clearInterval(timer);
  }, [visible, playing, reduced]);
  const select = index => { setStep(index); setPlaying(false); };
  return <section id="demo" className="sc-section sc-demo" ref={ref}>
    <div className="sc-container">
      <Reveal><SectionHeading number="02" label="Interactive AI demo" title="One Screenshot. Endless Learning Possibilities.">See how a design reference can become a focused set of build tasks.</SectionHeading></Reveal>
      <div className="sc-demo-panel">
        <div className="sc-panel-head"><span><Icon name="scan" size={18} /> Reference analyzer</span><span className="sc-demo-label">Simulated demo</span></div>
        <div className="sc-demo-grid">
          <div className="sc-demo-reference"><div className="sc-browser"><BrowserBar label="reference / form-studio.png" /><SitePreview id="demo-site" scanning={step < 3} scanStep={step} /></div>
            <p className="sc-demo-caption"><span className="sc-live-dot" />{step < 3 ? ['Analyzing navigation', 'Analyzing hero layout', 'Analyzing responsive structure'][step] : 'Analysis complete'}</p>
          </div>
          <div className="sc-task-stack"><p className="sc-small-label">GENERATED TASKS</p>
            {tasks.map(([title, copy, xp], index) => <div key={title} className={`sc-task-card ${index <= step ? 'is-generated' : ''}`}>
              <span className="sc-task-index">{index <= step ? <Icon name="check" size={15} /> : String(index + 1).padStart(2, '0')}</span>
              <span><strong>{title}</strong><small>{copy}</small></span><b>{xp}</b>
            </div>)}
          </div>
        </div>
        <div className="sc-demo-controls"><div className="sc-step-controls" aria-label="Demo stages">{['Navigation', 'Hero', 'Responsive', 'Complete'].map((name, index) => <button key={name} className={step === index ? 'is-active' : ''} aria-pressed={step === index} onClick={() => select(index)}>{name}</button>)}</div>
          <button className="sc-control-button" onClick={() => { if (reduced) { setStep(s => (s + 1) % 4); } else { setPlaying(!playing); } }}><Icon name={playing && !reduced ? 'pause' : 'play'} size={15} />{reduced ? 'Next step' : playing ? 'Pause' : 'Play'}</button>
        </div>
        <p className="sc-demo-note">Illustrative tasks and XP values. This preview does not run a live AI analysis.</p>
      </div>
    </div>
  </section>;
}

function Count({ value }) {
  const ref = useRef(null);
  const visible = useInView(ref);
  const reduced = useReducedMotion();
  const [number, setNumber] = useState(value);
  useEffect(() => {
    if (!visible || reduced) return undefined;
    let frame;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / 950);
      setNumber(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, reduced, value]);
  return <span ref={ref} aria-label={String(value)}>{number.toLocaleString('en-US')}</span>;
}

function Badge({ index, title }) {
  return <div className="sc-badge"><span className={`sc-badge-shape sc-badge-shape-${index}`}><Icon name={['award', 'bolt', 'layers'][index]} size={24} /></span><small>{title}</small></div>;
}

function Rewards() {
  const [levelUp, setLevelUp] = useState(false);
  return <section id="rewards" className="sc-section sc-rewards">
    <div className="sc-container">
      <Reveal><SectionHeading number="03" label="Gamified progress" title="Every Challenge Makes You Stronger.">Track experience, levels and completed work as your skills grow.</SectionHeading></Reveal>
      <Reveal className="sc-reward-grid">
        <div className={`sc-level-panel ${levelUp ? 'is-level-up' : ''}`}>
          <div className="sc-panel-head"><span><Icon name="chart" size={18} /> Learner profile</span><span className="sc-demo-label">Demo profile</span></div>
          <div className="sc-level-content"><div className="sc-level-emblem"><Icon name="award" size={34} /></div><div><p className="sc-small-label">{levelUp ? 'LEVEL 26 UNLOCKED' : 'CURRENT LEVEL · 25'}</p><h3>{levelUp ? 'Advanced UI Master' : 'UI Master'}</h3></div></div>
          <div className="sc-xp-row"><strong><Count value={levelUp ? 2500 : 2450} /> XP</strong><span>{levelUp ? '0 / 100' : '50 / 100'} XP to next level</span></div>
          <div className="sc-progress-track"><i style={{ width: levelUp ? '0%' : '50%' }} /></div>
          <button className="sc-control-button sc-level-button" onClick={() => setLevelUp(!levelUp)}><Icon name={levelUp ? 'refresh' : 'bolt'} size={15} />{levelUp ? 'Reset preview' : 'Preview level up'}</button>
          <div className="sc-stat-row">{[[24, 'Challenges'], [12, 'Day streak'], [8, 'Achievements']].map(([value, label]) => <div key={label}><strong><Count value={value} /></strong><span>{label}</span></div>)}</div>
        </div>
        <div className="sc-reward-side">
          <div className="sc-badges-panel"><div className="sc-panel-head"><span><Icon name="award" size={18} /> Achievements</span></div><div className="sc-badge-row"><Badge index={0} title="UI Builder" /><Badge index={1} title="On a Roll" /><Badge index={2} title="Task Master" /></div></div>
          <div className="sc-leader-panel"><div className="sc-panel-head"><span><Icon name="chart" size={18} /> Leaderboard preview</span></div>
            {[['01', 'Alex Morgan', '2,780'], ['02', 'You', '2,450'], ['03', 'Sam Rivera', '2,210']].map(([rank, name, xp]) => <div className={`sc-leader-row ${name === 'You' ? 'is-you' : ''}`} key={rank}><span>{rank}</span><strong>{name}</strong><b>{xp} XP</b></div>)}
          </div>
        </div>
      </Reveal>
      <p className="sc-section-note">Profile, achievements and leaderboard shown as illustrative examples.</p>
    </div>
  </section>;
}

const reviewSteps = ['Submission', 'AI review', 'AI feedback', 'Reviewers join', 'Connected', 'Approvals', 'Published'];

function Review() {
  const [step, setStep] = useState(0);
  const messages = ['The completed challenge is submitted.', 'AI begins evaluating the implementation.', 'AI feedback and a passing score are available.', 'Three independent peer reviewers join the process.', 'All three reviewers are connected to the challenge.', 'All three reviewers have returned passing scores.', 'The challenge is eligible for publication to the community.'];
  return <section id="review" className="sc-section sc-review">
    <div className="sc-container">
      <Reveal><SectionHeading number="04" label="Collaborative evaluation" title="AI Builds the Path. Humans Validate the Journey.">AI feedback helps learners improve. Three passing human reviews help validate a challenge before publication.</SectionHeading></Reveal>
      <Reveal>
        <div className="sc-review-panel">
          <div className="sc-panel-head"><span><Icon name="users" size={18} /> Evaluation workflow</span><span className="sc-demo-label">Workflow demo</span></div>
          <div className="sc-review-flow">
            <div className={`sc-flow-node ${step >= 0 ? 'is-on' : ''}`}><span><Icon name="code" size={25} /></span><strong>Submission</strong><small>Source file</small></div>
            <div className={`sc-flow-line ${step >= 1 ? 'is-on' : ''}`} />
            <div className={`sc-flow-node ${step >= 1 ? 'is-on' : ''}`}><span><Icon name="spark" size={25} /></span><strong>AI review</strong><small>{step >= 2 ? 'Score 92 / 100' : step >= 1 ? 'Evaluating' : 'Waiting'}</small></div>
            <div className={`sc-flow-line ${step >= 4 ? 'is-on' : ''}`} />
            <div className={`sc-reviewers ${step >= 3 ? 'is-on' : ''}`}><p className="sc-small-label">THREE PEER REVIEWERS</p>
              {[['AM', 'Alex'], ['SR', 'Sam'], ['JL', 'Jordan']].map(([initials, name], index) => <div className="sc-reviewer" key={name}><span>{initials}</span><strong>{name}</strong><small>{step >= 5 ? <><Icon name="check" size={12} /> {94 - index * 3}/100</> : step >= 4 ? 'Connected' : step >= 3 ? 'Joined' : 'Waiting'}</small></div>)}
            </div>
            <div className={`sc-flow-line ${step >= 6 ? 'is-on' : ''}`} />
            <div className={`sc-flow-node ${step >= 6 ? 'is-on' : ''}`}><span><Icon name="globe" size={25} /></span><strong>Publish</strong><small>{step >= 6 ? 'Community ready' : 'Awaiting review'}</small></div>
          </div>
          <div className="sc-review-controls"><p aria-live="polite"><span className="sc-live-dot" />{messages[step]}</p>
            <button className="sc-control-button" onClick={() => setStep(s => (s + 1) % 7)}><Icon name={step === 6 ? 'refresh' : 'arrow'} size={16} />{step === 6 ? 'Replay' : 'Next step'}</button>
          </div>
          <div className="sc-review-steps">{reviewSteps.map((name, index) => <button key={name} title={name} aria-label={name} aria-pressed={step === index} className={index <= step ? 'is-filled' : ''} onClick={() => setStep(index)} />)}</div>
        </div>
      </Reveal>
    </div>
  </section>;
}

function Closing() {
  return <section className="sc-closing"><div className="sc-container"><Reveal>
    <div className="sc-closing-panel"><div className="sc-closing-art" aria-hidden="true"><i /><i /><i /><i /></div>
      <div><p className="sc-kicker"><span>05</span><i />Your next step</p><h2>Ready to Become a UI Master?</h2><p>Your next challenge starts here.</p>
        <div className="sc-hero-actions"><Link className="sc-button sc-button-primary" to="/challenges">Start Learning <Icon name="arrow" size={18} /></Link><Link className="sc-button sc-button-outline" to="/register">Join SmartCoach</Link></div>
      </div>
    </div>
  </Reveal></div></section>;
}

export default function Showcase() {
  return <><Hero /><Journey /><Demo /><Rewards /><Review /><Closing /></>;
}
