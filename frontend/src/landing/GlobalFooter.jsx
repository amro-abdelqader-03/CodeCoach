import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo.jsx';
import { Icon } from './Visuals.jsx';
import './global-footer.css';

const links = [['/', 'Home'], ['/#journey', 'Learning Journey'], ['/#demo', 'AI Demo'], ['/#rewards', 'Rewards'], ['/#review', 'Peer Review'], ['/#pricing', 'Pricing']];

export default function GlobalFooter({ className = '' }) {
  return <footer className={`sc-global-footer ${className}`}>
    <div className="sc-global-footer-main">
      <div className="sc-global-footer-brand"><BrandLogo /><p>An AI-powered learning platform that transforms website designs into interactive challenges and helps learners grow through AI and peer evaluation.</p></div>
      <nav className="sc-global-footer-nav" aria-label="Footer navigation"><h2>Explore</h2>{links.map(([to, label]) => <Link key={label} to={to}>{label}</Link>)}</nav>
      <nav className="sc-global-footer-account" aria-label="Account links"><h2>Your account</h2><Link to="/login">Sign In</Link><Link to="/register">Join SmartCoach</Link></nav>
    </div>
    <div className="sc-global-footer-bottom"><span>Copyright © 2026 SmartCoach.</span><span>Built for the next generation of learners.</span><Link to="/#main-content">Back to top <Icon name="up" size={15} /></Link></div>
  </footer>;
}
