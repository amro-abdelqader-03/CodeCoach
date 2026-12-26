import { Link } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { Heading } from './UserUi.jsx';
import LandingLoading from '../landing/LandingLoading.jsx';

const Showcase = lazy(() => import('../landing/Showcase.jsx'));

export function HomePage() {
  return <Suspense fallback={<LandingLoading />}><Showcase /></Suspense>;
}

export function HowItWorksPage() {
  const steps = [
    ['01', 'Choose a challenge', 'Pick a published project or create one from a website you want to rebuild.'],
    ['02', 'Build one task at a time', 'Upload your source file for each task. Tasks unlock in order so you can focus.'],
    ['03', 'Get AI feedback', 'A local AI model reviews your code and gives you a score, strengths, and suggestions.'],
    ['04', 'Review with peers', 'Exchange evaluation points with other learners. Three passing reviews are required to publish your challenge.'],
    ['05', 'Grow your skills', 'Track XP, coins, completed tasks, and the work you have shared.'],
  ];
  return <section className="user-content">
    <Heading eyebrow="Your learning path" title="How Smart Coach works" copy="Practice frontend development through real projects, helpful reviews, and steady progress." />
    <div className="user-feature-grid user-steps">{steps.map(([number, title, copy]) => <article className="user-feature" key={number}><span>{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div>
    <Link className="user-button" to="/challenges">Find a challenge →</Link>
  </section>;
}
