import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { apiMessage, userApi } from '../shared/api.js';
import { useUser } from './UserContext.js';
import brandLogo from '../../images/Brand_logo.png';
import './user.css';
import LandingLoading from '../landing/LandingLoading.jsx';
const LandingShell = lazy(() => import('../landing/LandingShell.jsx'));

export default function UserLayout({ children }) {
  const { user, setUser } = useUser();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [signOutError, setSignOutError] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [theme, setTheme] = useState(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const result = await userApi('notifications');
      setNotifications(result.notifications?.data || []);
      setUnreadCount(Number(result.unread_count || 0));
    } catch { /* The API client clears expired user sessions. */ }
  }, [user]);

  const loadTheme = useCallback(async () => {
    if (!user) { setTheme(null); return; }
    try {
      const result = await userApi('inventory');
      const active = (result.items || []).find(item => item.type === 'theme' && item.pivot?.is_equipped);
      setTheme(active?.theme_config || null);
    } catch { setTheme(null); }
  }, [user]);

  useEffect(() => {
    loadNotifications();
    loadTheme();
    if (!user) return undefined;
    const timer = window.setInterval(loadNotifications, 30000);
    const inventoryChanged = () => loadTheme();
    window.addEventListener('user:inventory-changed', inventoryChanged);
    return () => { window.clearInterval(timer); window.removeEventListener('user:inventory-changed', inventoryChanged); };
  }, [user, loadNotifications, loadTheme]);

  async function signOut() {
    setSignOutError('');
    try {
      await userApi('logout', { method: 'POST' });
      setUser(null);
      navigate('/login', { replace: true });
    } catch (error) {
      setSignOutError(apiMessage(error));
    }
  }

  async function markRead(id) {
    try {
      await userApi(`notifications/${id}/read`, { method: 'PATCH' });
      await loadNotifications();
    } catch (error) {
      setSignOutError(apiMessage(error));
    }
  }

  if (pathname === '/') return <Suspense fallback={<LandingLoading />}><LandingShell user={user} onSignOut={signOut} error={signOutError}>{children}</LandingShell></Suspense>;

  return <div className="user-shell" style={theme ? { '--user-background': theme.background || '#0b101a', '--user-accent': theme.accent || '#5f94ff', '--user-surface': theme.surface || '#111824' } : undefined}>
    <header className="user-header">
      <Link className="user-brand" to="/"><img src={brandLogo} alt="" />Smart Coach</Link>
      <nav className="user-nav" aria-label="Main navigation">
        <NavLink to="/challenges">Challenges</NavLink><NavLink to="/how-it-works">How it works</NavLink>
        {user && <><NavLink to="/peer-evaluations">Peer reviews</NavLink><NavLink to="/progress">Progress</NavLink><NavLink to="/shop">Shop</NavLink><NavLink to="/ai-evaluation">AI Coach</NavLink></>}
      </nav>
      <div className="user-actions">{user ? <>
        <Link className="user-button user-button--soft" to="/challenges/create">Create challenge</Link>
        <button className="user-text-button" aria-label={`Notifications, ${unreadCount} unread`} onClick={() => setNotificationsOpen(open => !open)}>Notifications {unreadCount > 0 && <span>({unreadCount})</span>}</button>
        <Link className="user-avatar" to="/profile" title={user.name}>{String(user.name || 'U').slice(0, 1).toUpperCase()}</Link>
        <button className="user-text-button" onClick={signOut}>Sign out</button>
      </> : <><Link className="user-text-button" to="/login">Sign in</Link><Link className="user-button" to="/register">Join free</Link></>}</div>
      {notificationsOpen && user && <div className="user-card" role="region" aria-label="Notifications">
        <div className="user-list-row"><strong>Notifications</strong>{unreadCount > 0 && <button className="user-text-button" onClick={async () => { await userApi('notifications/read-all', { method: 'POST' }); await loadNotifications(); }}>Mark all read</button>}</div>
        {notifications.map(item => <button className="user-list-row" key={item.id} onClick={() => markRead(item.id)}><span><strong>{item.data?.title}</strong><br />{item.data?.message}</span>{!item.read_at && <span aria-label="Unread">●</span>}</button>)}
        {!notifications.length && <p className="user-muted">No notifications yet.</p>}
      </div>}
      {signOutError && <p role="alert" className="user-alert">{signOutError}</p>}
    </header>
    <main className="user-main">{children}</main>
    <footer className="user-footer"><Link className="user-brand" to="/"><img src={brandLogo} alt="" />Smart Coach</Link><p>Practice real frontend skills, one challenge at a time.</p><div><Link to="/challenges">Challenges</Link><Link to="/how-it-works">How it works</Link><Link to="/ai-evaluation">AI Coach</Link></div></footer>
  </div>;
}
