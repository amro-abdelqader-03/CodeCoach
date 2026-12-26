import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { apiMessage, storageUrl, userApi } from '../shared/api.js';
import { formatDate } from '../shared/format.js';
import Toast from '../components/Toast.jsx';
import { useUser } from './UserContext.js';
import GlobalFooter from '../landing/GlobalFooter.jsx';
import { BrandLogo } from '../landing/BrandLogo.jsx';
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
  const [toast, setToast] = useState('');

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
      setToast('Notification marked as read');
    } catch (error) {
      setSignOutError(apiMessage(error));
    }
  }

  if (pathname === '/') return <Suspense fallback={<LandingLoading />}><LandingShell user={user} onSignOut={signOut} error={signOutError}>{children}</LandingShell></Suspense>;

  return <div className="user-shell" style={theme ? { '--user-background': theme.background || '#0b101a', '--user-accent': theme.accent || '#5f94ff', '--user-surface': theme.surface || '#111824' } : undefined}>
    <header className="user-header">
      <BrandLogo className="user-brand" />
      <nav className="user-nav" aria-label="Main navigation">
        <NavLink to="/challenges">Challenges</NavLink><NavLink to="/how-it-works">How it works</NavLink>
        {user && <><NavLink to="/peer-evaluations">Peer reviews</NavLink><NavLink to="/progress">Progress</NavLink><NavLink to="/shop">Shop</NavLink><NavLink to="/ai-evaluation">AI Coach</NavLink></>}
      </nav>
      <div className="user-actions">{user ? <>
        <Link className="user-button user-button--soft" to="/challenges/create">Create challenge</Link>
        <button className="user-notification-trigger" type="button" aria-label={`Notifications, ${unreadCount} unread`} aria-expanded={notificationsOpen} aria-controls="user-notification-panel" onClick={() => setNotificationsOpen(open => !open)}>
          <span className="material-symbols-outlined" aria-hidden="true">notifications</span><span className="user-notification-label">Notifications</span>
          {unreadCount > 0 && <span className="user-notification-count" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
        </button>
        <Link className="user-avatar" to="/profile" title={user.name}>{user.profile_pic ? <img src={storageUrl(user.profile_pic)} alt="" /> : String(user.name || 'U').slice(0, 1).toUpperCase()}</Link>
        <button className="user-text-button" onClick={signOut}>Sign out</button>
      </> : <><Link className="user-text-button" to="/login">Sign in</Link><Link className="user-button" to="/register">Join free</Link></>}</div>
      {notificationsOpen && user && <div className="user-notification-panel" id="user-notification-panel" role="region" aria-label="Notifications">
        <div className="user-notification-heading"><div><strong>Notifications</strong><span>{unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}</span></div>{unreadCount > 0 && <button className="user-text-button" type="button" onClick={async () => { await userApi('notifications/read-all', { method: 'POST' }); await loadNotifications(); setToast('All notifications marked as read'); }}>Mark all read</button>}</div>
        <div className="user-notification-list">
          {notifications.map(item => <button className={`user-notification-item${item.read_at ? ' is-read' : ' is-unread'}`} key={item.id} type="button" onClick={() => markRead(item.id)}>
            <span className="user-notification-copy"><strong>{item.data?.title || 'SmartCoach update'}</strong><span>{item.data?.message}</span><time dateTime={item.created_at}>{formatDate(item.created_at, { dateStyle: 'medium', timeStyle: 'short' })}</time></span>
            {!item.read_at && <span className="user-notification-dot" aria-label="Unread" />}
          </button>)}
          {!notifications.length && <div className="user-notification-empty"><span className="material-symbols-outlined" aria-hidden="true">notifications_none</span><strong>No notifications yet</strong><span>Updates about your learning will show up here.</span></div>}
        </div>
      </div>}
      {signOutError && <p role="alert" className="user-alert">{signOutError}</p>}
    </header>
    <main className="user-main">{children}</main>
    <GlobalFooter className="user-global-footer" />
    <Toast message={toast} onDismiss={() => setToast('')} />
  </div>;
}
