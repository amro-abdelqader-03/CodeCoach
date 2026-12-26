import { lazy, Suspense, useState } from 'react';
import { useUser } from './UserContext.js';
import LandingLoading from '../landing/LandingLoading.jsx';
import './how-it-works.css';

const Showcase = lazy(() => import('../landing/Showcase.jsx'));

export function HomePage() {
  return <Suspense fallback={<LandingLoading />}><Showcase /></Suspense>;
}

export function HowItWorksPage() {
  const { user } = useUser();
  const [activeStep, setActiveStep] = useState(0);
  const steps = [
    { number: '01', short: 'Submit website', title: 'Start from a website reference.', copy: 'Create a challenge from a public website URL or a few screenshots. SmartCoach uses that reference to draft a project for learners.', details: ['Paste a public website URL', 'Or attach up to three screenshots', 'Review the challenge before saving'] },
    { number: '02', short: 'Generate tasks', title: 'Turn the reference into focused work.', copy: 'The local AI challenge generator drafts three frontend tasks. You can edit the title, brief, difficulty, and tasks before saving the draft.', details: ['AI builds a three-task draft', 'Tasks describe practical frontend work', 'Generated content stays editable'] },
    { number: '03', short: 'Build and earn XP', title: 'Work through one task at a time.', copy: 'Published challenges unlock tasks in order. Submit a source file for AI review; a passing task review awards 10 XP.', details: ['Locked tasks open in sequence', 'Submit source files for a task', 'Passing AI review earns 10 XP'] },
    { number: '04', short: 'Get evaluated', title: 'Pair AI feedback with peer review.', copy: 'AI review returns a score, strengths, and suggestions. To publish a challenge you created, all tasks must be complete and three peer evaluations must pass.', details: ['AI feedback gives a score and guidance', 'Three students review a challenge', 'Each passing human review scores 80 or higher'] },
    { number: '05', short: 'Grow and share', title: 'Track progress and publish your work.', copy: 'Your Profile and Progress pages show levels, XP, coins, task totals, and reviews. Once a draft meets its review requirements, publish it to the community library.', details: ['See progress on your account', 'Use coins in the rewards shop', 'Share approved challenges with learners'] },
  ];
  const step = steps[activeStep];
  const goTo = (index) => setActiveStep(Math.max(0, Math.min(steps.length - 1, index)));

  return <section className="how-tour" aria-labelledby="how-tour-title">
    <header className="how-tour-heading">
      <div><p className="how-tour-eyebrow">PRODUCT WALKTHROUGH</p><h1 id="how-tour-title">How SmartCoach Works</h1><p>Follow a challenge from its first reference through practice, feedback, and publication.</p></div>
      <div className="how-tour-progress" aria-label={`Step ${activeStep + 1} of ${steps.length}`}><div><span>JOURNEY PROGRESS</span><b>{String(activeStep + 1).padStart(2, '0')} <i>/ {String(steps.length).padStart(2, '0')}</i></b></div><div className="how-tour-progress-track" role="progressbar" aria-valuemin="1" aria-valuemax={steps.length} aria-valuenow={activeStep + 1} aria-label="Walkthrough progress"><span style={{ width: `${((activeStep + 1) / steps.length) * 100}%` }} /></div></div>
    </header>

    <nav className="how-tour-steps" role="tablist" aria-label="SmartCoach product journey">
      {steps.map((item, index) => <button className={`how-tour-step-tab${index === activeStep ? ' is-active' : ''}`} key={item.number} id={`how-step-tab-${index}`} type="button" role="tab" aria-selected={index === activeStep} aria-controls="how-tour-panel" tabIndex={index === activeStep ? 0 : -1} onClick={() => goTo(index)} onKeyDown={(event) => {
        const nextIndex = event.key === 'ArrowRight' ? (index + 1) % steps.length : event.key === 'ArrowLeft' ? (index - 1 + steps.length) % steps.length : event.key === 'Home' ? 0 : event.key === 'End' ? steps.length - 1 : null;
        if (nextIndex === null) return;
        event.preventDefault();
        goTo(nextIndex);
        window.requestAnimationFrame(() => document.getElementById(`how-step-tab-${nextIndex}`)?.focus());
      }}>
        <span>{item.number}</span><b>{item.short}</b>
      </button>)}
    </nav>

    <section className="how-tour-panel" id="how-tour-panel" role="tabpanel" tabIndex="0" aria-labelledby={`how-step-tab-${activeStep}`} key={step.number}>
      <div className="how-tour-copy">
        <p className="how-tour-step-label"><span>{step.number}</span> / 05 <i /> STEP {activeStep + 1}</p>
        <h2>{step.title}</h2>
        <p className="how-tour-description">{step.copy}</p>
        <ul className="how-tour-details">{step.details.map((detail) => <li key={detail}><span className="material-symbols-outlined" aria-hidden="true">check</span>{detail}</li>)}</ul>
        <div className="how-tour-controls"><button className="how-tour-control how-tour-previous" type="button" onClick={() => goTo(activeStep - 1)} disabled={activeStep === 0}><span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>Previous</button><button className="how-tour-control how-tour-next" type="button" onClick={() => goTo(activeStep === steps.length - 1 ? 0 : activeStep + 1)}>{activeStep === steps.length - 1 ? 'Start again' : 'Next step'}<span className="material-symbols-outlined" aria-hidden="true">{activeStep === steps.length - 1 ? 'replay' : 'arrow_forward'}</span></button></div>
      </div>
      <JourneyPreview step={activeStep} user={user} />
    </section>
  </section>;
}

function JourneyPreview({ step, user }) {
  return <div className="how-tour-preview" aria-label={`Interface preview for step ${step + 1}`}>
    <div className="how-preview-bar"><span className="how-preview-dots"><i /><i /><i /></span><span>SmartCoach <i>/</i> {['Create challenge', 'AI task draft', 'Challenge workspace', 'Review status', 'Your progress'][step]}</span><span className="how-preview-avatar">{user ? String(user.name || 'U').slice(0, 1).toUpperCase() : 'S'}</span></div>
    <div className="how-preview-content" key={step}>
      {step === 0 && <div className="how-preview-submit"><div className="how-preview-title"><span className="material-symbols-outlined">language</span><div><b>Challenge reference</b><small>Start with a website learners can recreate</small></div></div><label>PUBLIC WEBSITE URL<span className="how-preview-input"><i className="material-symbols-outlined">link</i>northstar.studio<i className="material-symbols-outlined how-preview-valid">check_circle</i></span></label><div className="how-mini-browser"><div><i /><i /><i /><span>northstar.studio</span></div><section><small>INDEPENDENT CREATIVE STUDIO</small><b>Designing<br />what’s next.</b><span>Strategy, identity and digital craft.</span></section></div><div className="how-preview-foot"><span><i className="material-symbols-outlined">image</i> Add screenshots instead</span><b>Continue <i className="material-symbols-outlined">arrow_forward</i></b></div></div>}
      {step === 1 && <div className="how-preview-generate"><div className="how-preview-title"><span className="material-symbols-outlined">auto_awesome</span><div><b>Challenge draft</b><small>AI generated · Ready for your review</small></div><span className="how-preview-status">EDITABLE</span></div><div className="how-preview-analysis"><div className="how-analysis-screen"><div /><div /><div /><span className="how-analysis-scan" /></div><div><small>REFERENCE ANALYSIS</small><b>Page structure identified</b><span>Navigation · Hero · Responsive layout</span></div></div><div className="how-preview-tasks"><p>GENERATED TASKS <span>3 tasks</span></p>{['Build the navigation', 'Recreate the hero section', 'Make the layout responsive'].map((task, index) => <div key={task}><b>0{index + 1}</b><span>{task}</span><i className="material-symbols-outlined">edit</i></div>)}</div></div>}
      {step === 2 && <div className="how-preview-workspace"><div className="how-workspace-heading"><div><small>CHALLENGE · NORTHSTAR STUDIO</small><b>Rebuild a creative studio</b></div><span className="how-workspace-tag">IN PROGRESS</span></div><div className="how-workspace-meter"><div><span>Challenge progress</span><b>1 / 3 tasks</b></div><i><span /></i></div><div className="how-workspace-task is-complete"><i className="material-symbols-outlined">check_circle</i><span><small>TASK 01 · COMPLETE</small><b>Build the navigation</b></span><strong>+10 XP</strong></div><div className="how-workspace-task is-current"><i className="material-symbols-outlined">radio_button_checked</i><span><small>TASK 02 · READY</small><b>Recreate the hero section</b></span><button type="button" tabIndex="-1">Submit work</button></div><div className="how-workspace-task is-locked"><i className="material-symbols-outlined">lock</i><span><small>TASK 03 · LOCKED</small><b>Make the layout responsive</b></span></div><div className="how-workspace-xp"><i className="material-symbols-outlined">bolt</i><span><small>XP EARNED ON A PASS</small><b>+10 XP</b></span><div><i /></div></div></div>}
      {step === 3 && <div className="how-preview-review"><div className="how-preview-title"><span className="material-symbols-outlined">fact_check</span><div><b>Challenge evaluation</b><small>AI feedback and human review</small></div><span className="how-review-progress">2 / 3 peers</span></div><div className="how-ai-result"><span className="material-symbols-outlined">psychology</span><div><small>AI REVIEW</small><b>Score and feedback ready</b><span>Strengths and areas to improve</span></div><span className="how-ai-pass">PASSED</span></div><div className="how-peer-review-list"><p>PEER REVIEWS <span>3 required to publish</span></p>{['Peer reviewer 01', 'Peer reviewer 02', 'Peer reviewer 03'].map((name, index) => <div key={name}><span className="how-review-initial">{['M', 'J', 'A'][index]}</span><b>{name}</b><span>{index < 2 ? 'Passed' : 'In review'}</span><i className={`material-symbols-outlined${index < 2 ? ' is-approved' : ''}`}>{index < 2 ? 'task_alt' : 'hourglass_top'}</i></div>)}</div><div className="how-review-note"><i className="material-symbols-outlined">info</i>Drafts publish after all tasks and three passing peer reviews.</div></div>}
      {step === 4 && <div className="how-preview-growth"><div className="how-preview-title"><span className="material-symbols-outlined">monitoring</span><div><b>Your learning progress</b><small>Profile and progress overview</small></div></div><div className="how-growth-level"><div><span><small>LEVEL</small><b>Level progression</b></span><i className="material-symbols-outlined">trending_up</i></div><div className="how-growth-track"><i /></div><small>XP and completed tasks build your progress</small></div><div className="how-growth-stats"><div><small>EXPERIENCE</small><b>XP</b></div><div><small>WALLET</small><b>Coins</b></div><div><small>PEER WORK</small><b>Reviews</b></div></div><div className="how-growth-lower"><div className="how-growth-rewards"><span className="material-symbols-outlined">redeem</span><span><small>REWARDS SHOP</small><b>Avatars and stickers</b></span><i className="material-symbols-outlined">arrow_forward</i></div><div className="how-growth-published"><span className="material-symbols-outlined">public</span><span><small>COMMUNITY LIBRARY</small><b>Published challenges</b></span><i className="material-symbols-outlined">arrow_forward</i></div></div></div>}
    </div>
    <div className="how-preview-disclaimer"><span />Illustrative interface preview</div>
  </div>;
}
