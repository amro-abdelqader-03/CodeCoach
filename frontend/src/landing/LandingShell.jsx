import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandMark, Icon } from './Visuals.jsx';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-800.css';
import './landing.css';
import './motion.css';

const navigation = [
  ['journey', 'Learning journey'],
  ['demo', 'AI demo'],
  ['rewards', 'Rewards'],
  ['review', 'Peer review'],
];

export function Brand() {
  return <Link className="sc-brand" to="/" aria-label="SmartCoach home"><BrandMark /><span>Smart<span>Coach</span></span></Link>;
}

export default function LandingShell({ user, onSignOut, error, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return <div className="sc-landing">
    <a className="sc-skip" href="#main-content">Skip to content</a>
    <header className="sc-header">
      <div className="sc-header-inner">
        <Brand />
        <button type="button" className="sc-menu-toggle" aria-expanded={menuOpen} aria-controls="sc-nav" onClick={() => setMenuOpen(!menuOpen)}><Icon name={menuOpen ? 'close' : 'menu'} /><span className="sc-sr">Toggle navigation</span></button>
        <nav id="sc-nav" className={`sc-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Landing navigation">
          {navigation.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setMenuOpen(false)}>{label}</a>)}
          <div className="sc-mobile-actions">
            <Link to={user ? '/profile' : '/login'} onClick={() => setMenuOpen(false)}>{user ? 'My profile' : 'Sign in'}</Link>
            <Link className="sc-button sc-button-primary" to={user ? '/challenges' : '/register'} onClick={() => setMenuOpen(false)}>{user ? 'Challenges' : 'Join SmartCoach'}</Link>
            {user && <button className="sc-control-button" onClick={onSignOut}>Sign out</button>}
          </div>
        </nav>
        <div className="sc-header-actions">
          {user ? <><Link className="sc-signin" to="/profile">My profile</Link><button className="sc-button sc-button-outline" onClick={onSignOut}>Sign out</button></> : <>
            <Link className="sc-signin" to="/login">Sign in</Link>
            <Link className="sc-button sc-button-primary" to="/register">Join SmartCoach <Icon name="arrow" /></Link>
          </>}
        </div>
      </div>
      {error && <p className="sc-container sc-header-error" role="alert">{error}</p>}
    </header>
    <main id="main-content">{children}</main>
    <footer className="sc-footer">
      <div className="sc-container sc-footer-inner"><Brand /><p>Learn by building.</p><div><Link to="/challenges">Challenges</Link><Link to="/how-it-works">How it works</Link><a href="#main-content">Back to top <Icon name="up" /></a></div></div>
    </footer>
  </div>;
}
