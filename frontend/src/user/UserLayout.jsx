import { Link, NavLink, useNavigate } from 'react-router-dom';
import { userApi } from '../shared/api.js';
import { useUser } from './UserContext.js';
import brandLogo from '../../images/Brand_logo.png';
import './user.css';
export default function UserLayout({
  children
}) {
  const {
    user,
    setUser
  } = useUser();
  const navigate = useNavigate();
  async function signOut() {
    try {
      await userApi('logout', {
        method: 'POST'
      });
    } finally {
      setUser(null);
      navigate('/');
    }
  }
  return <div className="user-shell">
    <header className="user-header"><Link className="user-brand" to="/"><img src={brandLogo} alt="" />Smart Coach</Link>
      <nav className="user-nav" aria-label="Main navigation">
        <NavLink to="/challenges">Challenges</NavLink><NavLink to="/how-it-works">How it works</NavLink>
        {user && <><NavLink to="/peer-evaluations">Peer reviews</NavLink><NavLink to="/progress">Progress</NavLink><NavLink to="/shop">Shop</NavLink><NavLink to="/ai-evaluation">AI Coach</NavLink></>}
      </nav>
      <div className="user-actions">{user ? <><Link className="user-button user-button--soft" to="/challenges/create">Create challenge</Link><Link className="user-avatar" to="/profile" title={user.name}>{String(user.name || 'U').slice(0, 1).toUpperCase()}</Link><button className="user-text-button" onClick={signOut}>Sign out</button></> : <><Link className="user-text-button" to="/login">Sign in</Link><Link className="user-button" to="/register">Join free</Link></>}</div>
    </header>
    <main className="user-main">{children}</main>
    <footer className="user-footer"><Link className="user-brand" to="/"><img src={brandLogo} alt="" />Smart Coach</Link><p>Practice real frontend skills, one challenge at a time.</p><div><Link to="/challenges">Challenges</Link><Link to="/how-it-works">How it works</Link><Link to="/ai-evaluation">AI Coach</Link></div></footer>
  </div>;
}
