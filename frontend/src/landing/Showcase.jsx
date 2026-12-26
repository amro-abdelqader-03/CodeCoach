import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useInView as useMotionInView, useMotionValue, useTransform, animate } from 'framer-motion';
import { BrowserBar, Icon, SitePreview, StageDiagram } from './Visuals.jsx';
import { ease, gsap, revealVariants, ScrollTrigger, useScene } from './motion.js';
import { apiMessage, userApi } from '../shared/api.js';
import { useUser } from '../user/UserContext.js';

const stages = [
  ['upload', 'Submit a Design', 'Add a public website URL or reference screenshots to start your own challenge.', 'Reference added', 'Website URL or screenshot'],
  ['spark', 'AI Task Generation', 'AI drafts three actionable tasks from your reference. Review and edit the draft before saving.', 'Draft generated', '3 ordered tasks'],
  ['code', 'Build & Earn XP', 'Build each task in order and submit your source file. Passing an AI review earns 10 XP per task.', 'Task completed', '+10 XP earned'],
  ['target', 'AI Evaluation', 'Receive an AI score, strengths and suggestions for your submitted implementation.', 'AI feedback ready', 'Passing score: 80 / 100'],
  ['users', 'Peer Evaluation', 'Arrange three human reviews. Each review must score at least 80 to count toward publication.', 'Peer reviews complete', '3 passing reviews'],
  ['globe', 'Publish Challenge', 'Once all tasks and three passing reviews are complete, publish your challenge to the community.', 'Challenge published', 'Available to learners'],
];
const heroMoments = [
  ['Task in progress', 'Build hero section', 'Reviewing the reference'],
  ['Task complete', 'Build hero section', '+10 XP earned'],
  ['Next task ready', 'Make it responsive', 'Continue your challenge'],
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
  const reduced = useReducedMotion();
  return <motion.div className={`sc-reveal ${className}`} variants={revealVariants}
    initial={reduced ? false : 'hidden'} animate={reduced ? 'shown' : undefined} whileInView="shown" viewport={{ once: true, amount: 0.12 }}>{children}</motion.div>;
}

function SectionHeading({ number, label, title, children }) {
  return <div className="sc-section-heading">
    <p className="sc-kicker"><span>{number}</span><i />{label}</p>
    <h2>{title}</h2>
    {children && <p className="sc-section-copy">{children}</p>}
  </div>;
}

function Hero() {
  const scene = useRef(null);
  const art = useRef(null);
  const visible = useMotionInView(scene, { amount: 0.1 });
  const reduced = useReducedMotion();
  const [moment, setMoment] = useState(0);
  const [compactPreview, setCompactPreview] = useState(false);
  useEffect(() => {
    if (!visible || reduced) return undefined;
    const timer = window.setInterval(() => setMoment(value => (value + 1) % 3), 4200);
    return () => window.clearInterval(timer);
  }, [visible, reduced]);
  useScene(scene, root => {
    const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });
    timeline.from('.sc-hero-tag, .sc-hero h1, .sc-hero-subtitle, .sc-hero-description, .sc-hero-actions', {
      y: 20, opacity: 0, duration: 0.75, stagger: 0.085,
    }).from('.sc-workspace', { scale: 0.96, opacity: 0, duration: 0.85 }, 0.12)
      .from('.sc-art-caption', { y: 8, opacity: 0, duration: 0.55 }, 0.48);
    const media = gsap.matchMedia();
    media.add('(pointer: fine) and (min-width: 801px)', () => {
      const targets = [
        [root.querySelector('.sc-workspace'), 9],
        [root.querySelector('.sc-hero-light'), 42],
      ].map(([element, depth]) => ({ depth, x: gsap.quickTo(element, 'x', { duration: 0.65, ease: 'power3.out' }), y: gsap.quickTo(element, 'y', { duration: 0.65, ease: 'power3.out' }) }));
      const move = event => {
        if (event.pointerType !== 'mouse') return;
        const bounds = root.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        targets.forEach(target => { target.x(x * target.depth); target.y(y * target.depth); });
      };
      const reset = () => targets.forEach(target => { target.x(0); target.y(0); });
      root.addEventListener('pointermove', move);
      root.addEventListener('pointerleave', reset);
      return () => {
        root.removeEventListener('pointermove', move);
        root.removeEventListener('pointerleave', reset);
        targets.forEach(target => { target.x.tween.kill(); target.y.tween.kill(); });
      };
    });
    return () => media.revert();
  });
  return <section className="sc-hero" ref={scene}>
    <div className="sc-hero-light" aria-hidden="true" />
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
      <div className="sc-hero-art" ref={art} role="img" aria-label="Illustrative SmartCoach workspace with a design reference, completed task and XP reward">
        <div className="sc-art-grid" aria-hidden="true" />
        <div className="sc-orbit sc-orbit-one" /><div className="sc-orbit sc-orbit-two" />
        <div className="sc-art-coordinate"><span /> WORKSPACE / 01</div>
        <div className="sc-workspace">
          <div className="sc-workspace-header"><span className="sc-workspace-title"><Icon name="layers" size={16} /> Challenge workspace</span>
            <button className="sc-workspace-preview-toggle" aria-label={compactPreview ? 'Show desktop reference preview' : 'Show compact reference preview'} aria-pressed={compactPreview} onClick={() => setCompactPreview(value => !value)}><i /> {compactPreview ? 'Compact' : 'Preview'}</button>
          </div>
          <div className="sc-workspace-content">
            <div className="sc-workspace-label"><span>DESIGN REFERENCE</span><Icon name="scan" size={14} /></div>
            <div className="sc-browser"><BrowserBar label={compactPreview ? 'form.studio / 390px' : 'form.studio / home'} /><SitePreview id="hero-site" compact={compactPreview} /></div>
            <div className="sc-workspace-foot"><span><i /> {compactPreview ? 'Compact preview' : 'Reference loaded'}</span><AnimatePresence mode="wait" initial={false}><motion.span className="sc-hero-notice" key={moment} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.28, ease }}>{heroMoments[moment][0]}</motion.span></AnimatePresence></div>
          </div>
        </div>
        <motion.div className="sc-float-task" key={moment} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32, ease }}>
          <span className="sc-float-icon"><Icon name={moment === 0 ? 'code' : 'check'} size={19} /></span>
          <span><small>{heroMoments[moment][0]}</small><strong>{heroMoments[moment][1]}</strong></span>
        </motion.div>
        <AnimatePresence mode="wait" initial={false}><motion.div className="sc-float-xp" key={moment === 1 ? 'xp' : 'progress'} initial={{ opacity: 0, scale: 0.88, y: 5 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: 0.3, ease }}>
          <Icon name={moment === 1 ? 'bolt' : 'chart'} size={19} /><strong>{moment === 1 ? '+10 XP' : moment === 2 ? 'Next task' : 'In progress'}</strong>
        </motion.div></AnimatePresence>
        <div className="sc-art-caption"><span className="sc-live-dot" /> SMARTCOACH WORKSPACE</div>
      </div>
    </div>
    <div className="sc-container sc-hero-bottom"><span><i /> PRODUCT OVERVIEW</span><a href="#journey">Scroll to explore <span>↓</span></a></div>
  </section>;
}

function Journey() {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const ref = useRef(null);
  const list = useRef(null);
  const visible = useInView(ref);
  const [icon, title, description, status, detail] = stages[active];
  useScene(ref, () => {
    const line = list.current.querySelector('.sc-journey-progress');
    const media = gsap.matchMedia();
    media.add('(min-width: 801px)', () => {
      let previous = -1;
      const trigger = ScrollTrigger.create({
        trigger: list.current, start: 'top 48%', end: 'bottom 48%',
        onUpdate: self => {
          const next = Math.min(5, Math.floor(self.progress * 6));
          if (next !== previous && self.isActive) { previous = next; setActive(next); }
        },
      });
      gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: {
        trigger: list.current, start: 'top 65%', end: 'bottom 48%', scrub: 0.45,
      } });
      return () => trigger.kill();
    });
    media.add('(max-width: 800px)', () => {
      gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: {
        trigger: list.current, start: 'top 65%', end: 'bottom 65%', scrub: 0.35,
      } });
    });
    return () => media.revert();
  });
  const detailPanel = (mobile = false) => <motion.div className={`sc-stage-detail ${mobile ? 'sc-detail-mobile' : 'sc-detail-desktop'}`} key={active}
    initial={{ opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -7 }}
    transition={{ duration: 0.26, ease }}>
    <StageDiagram stage={active} />
    <div className="sc-detail-top"><span>STAGE {String(active + 1).padStart(2, '0')} / 06</span><Icon name="layers" size={16} /></div>
    <div className="sc-detail-content"><div className="sc-detail-icon"><Icon name={icon} size={34} /></div><h3>{title}</h3><p>{description}</p></div>
    <div className="sc-detail-status"><span><Icon name="check" size={15} /> {status}</span><strong>{detail}</strong></div>
    <div className="sc-detail-steps" aria-hidden="true">{stages.map((stage, index) => <i key={stage[1]} className={index <= active ? 'is-filled' : ''} />)}</div>
  </motion.div>;
  return <section id="journey" className="sc-section sc-journey" ref={ref}>
    <div className="sc-container">
      <Reveal><SectionHeading number="01" label="The learning loop" title="Your Learning Journey">From the first reference to a published challenge, every step has a purpose.</SectionHeading></Reveal>
      <div className={`sc-journey-layout ${visible ? 'is-visible' : ''}`}>
        <div className="sc-stage-list" ref={list} aria-label="Learning journey stages">
          <span className="sc-journey-progress" aria-hidden="true" />
          {stages.map(([stageIcon, stageTitle], index) => <Fragment key={stageTitle}><motion.button type="button" className={`sc-stage ${active === index ? 'is-active' : index < active ? 'is-complete' : ''}`} aria-pressed={active === index} onClick={() => setActive(index)}
            initial={reduced ? false : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, delay: index * 0.055, ease }} whileTap={{ scale: 0.985 }}>
            <span className="sc-stage-number">{String(index + 1).padStart(2, '0')}</span><span className="sc-stage-name"><Icon name={stageIcon} size={18} />{stageTitle}</span><Icon name="arrow" size={16} className="sc-stage-arrow" />
          </motion.button>{active === index && detailPanel(true)}</Fragment>)}
        </div>
        <AnimatePresence mode="wait" initial={false}>{detailPanel()}</AnimatePresence>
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
    if (!visible || !playing || reduced || step === 4) return undefined;
    const timer = window.setTimeout(() => setStep(s => Math.min(4, s + 1)), 2200);
    return () => window.clearTimeout(timer);
  }, [visible, playing, reduced, step]);
  const select = index => { setStep(index); setPlaying(false); };
  return <section id="demo" className="sc-section sc-demo" ref={ref}>
    <div className="sc-container">
      <Reveal><SectionHeading number="02" label="Interactive AI demo" title="One Screenshot. Endless Learning Possibilities.">See how a design reference can become a focused set of build tasks.</SectionHeading></Reveal>
      <div className="sc-demo-panel">
        <div className="sc-panel-head"><span><Icon name="scan" size={18} /> Reference analyzer</span><span className="sc-demo-label">Simulated demo</span></div>
        <div className="sc-demo-grid">
          <div className="sc-demo-reference"><div className="sc-browser"><BrowserBar label="reference / form-studio.png" /><SitePreview id="demo-site" scanning={step > 0 && step < 4} scanStep={step - 1} /></div>
            <p className="sc-demo-caption"><span className="sc-live-dot" />{['Reference image ready', 'Analyzing navigation', 'Analyzing hero layout', 'Analyzing responsive structure', 'Analysis complete'][step]}</p>
          </div>
          <div className="sc-task-stack"><p className="sc-small-label">GENERATED TASKS</p>
            {tasks.map(([title, copy, xp], index) => <motion.div key={title} className={`sc-task-card ${index < step ? 'is-generated' : ''}`}
              initial={false} animate={{ opacity: index < step ? 1 : 0.48, x: index < step ? 0 : 5 }}
              transition={{ duration: 0.42, delay: index < step ? index * 0.07 : 0, ease }}>
              <span className="sc-task-index">{index < step ? <Icon name="check" size={15} /> : String(index + 1).padStart(2, '0')}</span>
              <span><strong>{title}</strong><small>{copy}</small></span>
              <motion.b initial={false} animate={{ scale: index < step ? 1 : 0.92, opacity: index < step ? 1 : 0.68 }} transition={{ type: 'spring', stiffness: 260, damping: 20, delay: index < step ? index * 0.08 : 0 }}>{xp}</motion.b>
            </motion.div>)}
          </div>
        </div>
        <div className="sc-demo-controls"><div className="sc-step-controls" aria-label="Demo stages">{['Reference', 'Navigation', 'Hero', 'Responsive', 'Complete'].map((name, index) => <button key={name} className={step === index ? 'is-active' : ''} aria-pressed={step === index} onClick={() => select(index)}>{name}</button>)}</div>
          <button className="sc-control-button" onClick={() => {
            if (reduced) { setStep(s => (s + 1) % 5); return; }
            if (step === 4) { setStep(0); setPlaying(true); } else setPlaying(!playing);
          }}><Icon name={step === 4 ? 'refresh' : playing && !reduced ? 'pause' : 'play'} size={15} />{reduced ? 'Next step' : step === 4 ? 'Replay' : playing ? 'Pause' : 'Play'}</button>
        </div>
        <p className="sc-demo-note">Illustrative tasks and XP values. This preview does not run a live AI analysis.</p>
      </div>
    </div>
  </section>;
}

function Count({ value }) {
  const ref = useRef(null);
  const visible = useMotionInView(ref, { once: true });
  const reduced = useReducedMotion();
  const number = useMotionValue(value);
  const formatted = useTransform(number, n => Math.round(n).toLocaleString('en-US'));
  const started = useRef(false);
  useEffect(() => {
    if (!visible || reduced) { number.set(value); return undefined; }
    if (!started.current) { number.set(0); started.current = true; }
    const animation = animate(number, value, { duration: 1, ease: 'easeOut' });
    return () => animation.stop();
  }, [visible, reduced, value, number]);
  return <motion.span ref={ref} aria-label={String(value)}>{formatted}</motion.span>;
}

function Badge({ index, title }) {
  const reduced = useReducedMotion();
  return <motion.div className="sc-badge" initial={reduced ? false : { opacity: 0, y: 12, scale: 0.9 }} whileInView={{ opacity: 1, y: 0, scale: 1 }}
    viewport={{ once: true }} transition={{ duration: 0.55, delay: index * 0.12, ease }}>
    <span className={`sc-badge-shape sc-badge-shape-${index}`}><Icon name={['award', 'bolt', 'layers'][index]} size={24} /></span><small>{title}</small>
  </motion.div>;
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
          <div className="sc-progress-track"><motion.i initial={false} animate={{ width: levelUp ? '0%' : '50%' }} transition={{ duration: 0.8, ease }} /></div>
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

const reviewSteps = ['Submission', 'AI review', 'AI feedback', 'Alex joins', 'Sam joins', 'Jordan joins', 'Alex approves', 'Sam approves', 'Jordan approves', 'Published'];

function Review() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!playing || step === 9) return undefined;
    const timer = window.setTimeout(() => setStep(s => Math.min(9, s + 1)), reduced ? 1100 : 1450);
    return () => window.clearTimeout(timer);
  }, [playing, step, reduced]);
  const selectStep = next => { setStep(Math.max(0, Math.min(9, next))); setPlaying(false); setHasStarted(true); };
  const reset = () => { setStep(0); setPlaying(false); setHasStarted(false); };
  const play = () => {
    const restart = step === 9;
    if (restart) setStep(0);
    setHasStarted(true);
    setPlaying(true);
  };
  const token = active => active ? <motion.i className="sc-flow-token" layoutId="review-token" transition={{ type: 'spring', stiffness: 190, damping: 24 }} /> : null;
  const messages = [
    'The completed challenge is submitted.',
    'AI begins evaluating the implementation.',
    'AI feedback is ready with a passing score of 92 / 100.',
    'Alex joins as the first peer reviewer.',
    'Sam joins as the second peer reviewer.',
    'Jordan joins. All three reviewers are connected.',
    'Alex approves the challenge with 94 / 100.',
    'Sam approves the challenge with 91 / 100.',
    'Jordan approves the challenge with 88 / 100.',
    'Challenge published. The community can now explore it.',
  ];
  const reviewerStatus = index => {
    const joinStep = 3 + index;
    const approveStep = 6 + index;
    if (step >= approveStep) return <><Icon name="check" size={12} /> {94 - index * 3}/100</>;
    if (step >= 5) return 'Connected';
    if (step >= joinStep) return 'Joined';
    return 'Waiting';
  };
  return <section id="review" className="sc-section sc-review">
    <div className="sc-container">
      <Reveal><SectionHeading number="04" label="Collaborative evaluation" title="AI Builds the Path. Humans Validate the Journey.">AI feedback helps learners improve. Three passing human reviews help validate a challenge before publication.</SectionHeading></Reveal>
      <Reveal>
        <div className="sc-review-panel">
          <div className="sc-panel-head"><span><Icon name="users" size={18} /> Evaluation workflow</span><span className="sc-demo-label">Workflow demo</span></div>
          <LayoutGroup id="evaluation-flow"><div className="sc-review-flow">
            <div className={`sc-flow-node ${step >= 0 ? 'is-on' : ''}`}><span><Icon name="code" size={25} />{token(step === 0)}</span><strong>Submission</strong><small>{step > 0 ? 'Submitted' : 'Ready'}</small></div>
            <div className={`sc-flow-line ${step >= 1 ? 'is-on' : ''}`} />
            <div className={`sc-flow-node ${step >= 1 ? 'is-on' : ''} ${step === 1 ? 'is-evaluating' : ''}`}><span><Icon name="spark" size={25} />{token(step === 1 || step === 2)}</span><strong>AI Review</strong><small>{step >= 2 ? 'Score 92 / 100' : step >= 1 ? 'Evaluating' : 'Waiting'}</small></div>
            <div className={`sc-flow-line ${step >= 3 ? 'is-on' : ''}`} />
            <div className={`sc-reviewers ${step >= 3 ? 'is-on' : ''} ${step >= 5 ? 'is-connected' : ''}`}><p className="sc-small-label">THREE PEER REVIEWERS</p>{token(step >= 3 && step <= 8)}
              {[['AM', 'Alex'], ['SR', 'Sam'], ['JL', 'Jordan']].map(([initials, name], index) => <motion.div className={`sc-reviewer ${step >= 5 ? 'is-connected' : ''}`} style={{ '--review-index': index }} key={name}
                initial={false} animate={{ opacity: step >= 3 + index ? 1 : 0.42, x: step >= 3 + index ? 0 : -4 }} transition={{ duration: 0.35, delay: step >= 3 + index ? index * 0.06 : 0 }}>
                <span>{initials}</span><strong>{name}</strong>
                <AnimatePresence mode="wait" initial={false}><motion.small key={step >= 6 + index ? 'approved' : step >= 5 ? 'connected' : step >= 3 + index ? 'joined' : 'waiting'}
                  initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  {reviewerStatus(index)}
                </motion.small></AnimatePresence>
              </motion.div>)}
            </div>
            <div className={`sc-flow-line ${step >= 9 ? 'is-on' : ''}`} />
            <div className={`sc-flow-node ${step >= 9 ? 'is-on is-published' : ''}`}><span><Icon name="globe" size={25} />{token(step === 9)}</span><strong>Challenge</strong><small>{step >= 9 ? 'Published' : 'Awaiting review'}</small></div>
          </div></LayoutGroup>
          <div className="sc-review-controls"><p aria-live="polite"><span className="sc-live-dot" /><AnimatePresence mode="wait" initial={false}><motion.span key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>{messages[step]}</motion.span></AnimatePresence></p>
            <div className="sc-review-actions">
              <button className="sc-control-button" onClick={() => playing ? setPlaying(false) : play()}><Icon name={playing ? 'pause' : 'play'} size={15} />{playing ? 'Pause' : step === 9 ? 'Play Again' : 'Play Workflow'}</button>
              <button className="sc-control-button" disabled={step === 9} onClick={() => selectStep(step + 1)}><Icon name="arrow" size={16} />Next Step</button>
              {hasStarted && <button className="sc-control-button sc-reset-button" onClick={reset}><Icon name="refresh" size={15} />Reset Demo</button>}
            </div>
          </div>
          <div className="sc-review-steps">{reviewSteps.map((name, index) => <button key={name} title={name} aria-label={name} aria-pressed={step === index} className={index <= step ? 'is-filled' : ''} onClick={() => selectStep(index)} />)}</div>
        </div>
      </Reveal>
    </div>
  </section>;
}

const planFeatures = {
  free: [
    '1 Challenge per day',
    '1 AI Evaluation per day',
    'Access to the SmartCoach learning platform',
    'Earn XP and progress through levels',
    'Access to the community',
  ],
  premium: [
    'Unlimited Challenges',
    'Unlimited AI Evaluations',
    'Access to all Free plan features',
    'Unlimited daily learning activity',
    'Full access to the SmartCoach experience',
  ],
};

function Pricing() {
  const [premiumMessage, setPremiumMessage] = useState('');
  const [billingBusy, setBillingBusy] = useState(false);
  const { user, loading: userLoading, setUser } = useUser();
  const navigate = useNavigate();
  const premiumActive = user?.has_premium_access === true;
  const cancelAtPeriodEnd = Boolean(user?.subscription_cancel_at_period_end);
  const subscriptionNeedsAttention = ['past_due', 'incomplete', 'unpaid', 'paused'].includes(user?.subscription_status);

  async function handlePremiumCheckout() {
    setPremiumMessage('');
    if (!user) {
      navigate('/login');
      return;
    }
    if (userLoading || billingBusy || premiumActive) return;
    setBillingBusy(true);
    try {
      const result = await userApi('billing/checkout', { method: 'POST' });
      if (!result.checkout_url) throw new Error('Stripe did not return a checkout link. Please try again.');
      window.location.assign(result.checkout_url);
    } catch (error) {
      setPremiumMessage(apiMessage(error));
    } finally {
      setBillingBusy(false);
    }
  }

  async function cancelPremium() {
    if (!user || billingBusy || cancelAtPeriodEnd) return;
    if (!window.confirm('Cancel Premium at the end of the current billing period?')) return;
    setBillingBusy(true);
    setPremiumMessage('');
    try {
      const result = await userApi('billing/cancel', { method: 'POST' });
      const subscription = result.subscription;
      if (subscription) setUser({ ...user, plan: subscription.plan, subscription_status: subscription.status, subscription_ends_at: subscription.ends_at, subscription_cancel_at_period_end: subscription.cancel_at_period_end });
      setPremiumMessage(result.message || 'Cancellation scheduled. Premium remains available until the current billing period ends.');
    } catch (error) {
      setPremiumMessage(apiMessage(error));
    } finally {
      setBillingBusy(false);
    }
  }

  async function openBillingPortal() {
    if (!user || billingBusy) return;
    setBillingBusy(true);
    setPremiumMessage('');
    try {
      const result = await userApi('billing/portal', { method: 'POST' });
      if (!result.portal_url) throw new Error('Stripe did not return a billing link.');
      window.location.assign(result.portal_url);
    } catch (error) {
      setPremiumMessage(apiMessage(error));
    } finally {
      setBillingBusy(false);
    }
  }
  return <section id="pricing" className="sc-section sc-pricing">
    <div className="sc-container">
      <Reveal><SectionHeading number="05" label="Plans that grow with you" title="Choose Your Learning Experience">Start learning for free, or unlock unlimited possibilities with SmartCoach Premium.</SectionHeading></Reveal>
      <div className="sc-pricing-grid">
        <motion.article className="sc-plan-card sc-plan-free" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.18 }} transition={{ duration: 0.6, ease }} whileHover={{ y: -5 }} whileTap={{ scale: 0.99 }}>
          <div className="sc-plan-top"><span className="sc-plan-icon"><Icon name="layers" size={19} /></span><span className="sc-plan-label">Get started</span></div>
          <h3>Free</h3>
          <p className="sc-plan-description">Everything you need to start your learning journey.</p>
          <p className="sc-plan-price"><strong>$0</strong><span>/ month</span></p>
          {user?.plan === 'free' ? <span className="sc-button sc-button-outline sc-plan-cta sc-plan-current" aria-current="true">Current plan</span> : premiumActive ? <button type="button" className="sc-button sc-button-outline sc-plan-cta" disabled={billingBusy || cancelAtPeriodEnd} onClick={cancelPremium}>{cancelAtPeriodEnd ? 'Switch to Free scheduled' : billingBusy ? 'Updating subscription…' : 'Switch to Free'}</button> : <Link className="sc-button sc-button-outline sc-plan-cta" to={user ? '/profile' : '/register'}>{user ? 'View account' : 'Get Started Free'} <Icon name="arrow" size={17} /></Link>}
          <div className="sc-plan-divider" />
          <p className="sc-plan-includes">Included in your plan</p>
          <ul className="sc-plan-features">{planFeatures.free.map(feature => <li key={feature}><Icon name="check" size={16} />{feature}</li>)}</ul>
        </motion.article>
        <motion.article className="sc-plan-card sc-plan-premium" initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.18 }} transition={{ duration: 0.65, delay: 0.1, ease }} whileHover={{ y: -7 }} whileTap={{ scale: 0.99 }}>
          <span className="sc-plan-popular"><Icon name="spark" size={13} /> Most Popular</span>
          <div className="sc-plan-top"><span className="sc-plan-icon"><Icon name="bolt" size={19} /></span><span className="sc-plan-label">For the full experience</span></div>
          <h3>Premium</h3>
          <p className="sc-plan-description">Unlock your full learning potential without daily limits.</p>
          <p className="sc-plan-price"><strong>$20</strong><span>/ month</span></p>
          <motion.button className="sc-button sc-button-primary sc-plan-cta" onClick={handlePremiumCheckout} disabled={billingBusy || userLoading || premiumActive || subscriptionNeedsAttention} whileHover={{ scale: 1.025 }} whileTap={{ scale: 0.97 }}>{billingBusy ? 'Please wait…' : premiumActive ? 'Already Premium' : subscriptionNeedsAttention ? 'Subscription needs attention' : 'Get Premium'} {!premiumActive && !subscriptionNeedsAttention && <Icon name="arrow" size={17} />}</motion.button>
          {premiumActive && <button type="button" className="sc-plan-cancel" disabled={billingBusy || cancelAtPeriodEnd} onClick={cancelPremium}>{cancelAtPeriodEnd ? 'Cancellation scheduled' : billingBusy ? 'Updating subscription…' : 'Cancel at period end'}</button>}
          {subscriptionNeedsAttention && user?.has_stripe_customer && <button type="button" className="sc-plan-cancel" disabled={billingBusy} onClick={openBillingPortal}>{billingBusy ? 'Opening billing…' : 'Manage billing'}</button>}
          <div className="sc-plan-divider" />
          <p className="sc-plan-includes">Everything in Free, plus</p>
          <ul className="sc-plan-features">{planFeatures.premium.map(feature => <li key={feature}><Icon name="check" size={16} />{feature}</li>)}</ul>
        </motion.article>
      </div>
      <AnimatePresence>{premiumMessage && <motion.p className="sc-pricing-notice" role="status" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease }}><Icon name="spark" size={16} />{premiumMessage}</motion.p>}</AnimatePresence>
      <p className="sc-pricing-caveat">Premium subscriptions are billed at $20 USD monthly through Stripe Checkout. Free plan limits are enforced by SmartCoach.</p>
    </div>
  </section>;
}

function Closing() {
  return <section className="sc-closing"><div className="sc-container"><Reveal>
    <div className="sc-closing-panel"><div className="sc-closing-art" aria-hidden="true"><i /><i /><i /><i /></div>
      <div><p className="sc-kicker"><span>06</span><i />Your next step</p><h2>Ready to Become a UI Master?</h2><p>Your next challenge starts here.</p>
        <div className="sc-hero-actions"><Link className="sc-button sc-button-primary" to="/challenges">Start Learning <Icon name="arrow" size={18} /></Link><Link className="sc-button sc-button-outline" to="/register">Join SmartCoach</Link></div>
      </div>
    </div>
  </Reveal></div></section>;
}

export default function Showcase() {
  return <MotionConfig reducedMotion="user"><Hero /><Journey /><Demo /><Rewards /><Review /><Pricing /><Closing /></MotionConfig>;
}
