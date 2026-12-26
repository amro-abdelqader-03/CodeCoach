import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, apiMessage, clearAdminToken } from '../shared/api.js';
import { formatDate } from '../shared/format.js';
import Toast from './Toast.jsx';
import { BrandLogo } from '../landing/BrandLogo.jsx';
import GlobalFooter from '../landing/GlobalFooter.jsx';
import { Icon } from './Ui.jsx';
import { useAdminUi } from '../store.js';

const navigation = [
  ['dashboard', '/admin/dashboard', 'grid_view', 'Dashboard'],
  ['users', '/admin/users', 'group', 'Users'],
  ['challenges', '/admin/challenges', 'code_blocks', 'Challenges'],
  ['evaluations', '/admin/evaluations', 'analytics', 'Evaluations'],
  ['appointments', '/admin/appointments', 'calendar_month', 'Appointments'],
  ['shop-items', '/admin/shop-items', 'shopping_bag', 'Shop items'],
  ['reports', '/admin/reports', 'description', 'Reports'],
  ['settings', '/admin/settings', 'settings', 'Settings'],
];

const activeNavigation = {
  'user-form': 'users',
  'challenge-form': 'challenges',
  'challenge-show': 'challenges',
  'appointment-form': 'appointments',
  'item-form': 'shop-items',
};

const pageHeadings = {
  dashboard: 'Dashboard Overview',
  users: 'Users',
  'user-form': 'Create user',
  challenges: 'Challenges',
  'challenge-form': 'Create challenge',
  'challenge-show': 'Challenge details',
  appointments: 'Appointments',
  'appointment-form': 'Create appointment',
  'shop-items': 'Shop items',
  'item-form': 'Create shop item',
  record: 'Record details',
  evaluations: 'Evaluation Queue',
  reports: 'Reports & Analytics',
  settings: 'Settings',
};

export default function AdminLayout({ page, admin, children }) {
  const { message, setMessage, searchTerm, setSearchTerm } = useAdminUi();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toast, setToast] = useState('');
  const active = activeNavigation[page] || page;

  async function loadNotifications() {
    try {
      const result = await api('notifications');
      setNotifications(result.notifications?.data || []);
      setUnreadCount(Number(result.unread_count || 0));
    } catch { /* Authentication errors are handled by the shared API client. */ }
  }
  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 30000);
    return () => window.clearInterval(timer);
  }, []);
  async function markNotificationRead(id) {
    await api(`notifications/${id}/read`, { method: 'PATCH' });
    await loadNotifications();
    setToast('Notification marked as read');
  }

  async function logout() {
    setLogoutBusy(true);
    try {
      await api('logout', { method: 'POST' });
    } catch (error) {
      if (error?.response?.status !== 401) setMessage(apiMessage(error));
    } finally {
      clearAdminToken();
      navigate('/admin/login', { replace: true });
    }
  }

  return (
    <div className="min-h-screen bg-background font-body-md text-on-surface antialiased selection:bg-primary-container selection:text-on-primary-container">
      <aside id="admin-sidebar" className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col justify-between bg-surface-container-lowest shadow-xl transition-transform md:translate-x-0${menuOpen ? '' : ' -translate-x-full'}`}>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="flex h-16 items-center justify-between px-4">
            <BrandLogo to="/admin/dashboard" className="gap-2.5 [&_.sc-mark]:h-9 [&_.sc-mark]:w-9 [&>span]:font-headline-sm [&>span]:text-headline-sm [&>span]:font-semibold" />
            <span className="rounded bg-primary-container/20 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-secondary">Admin</span>
          </div>
          <nav className="flex-1 space-y-1 px-2 py-4" aria-label="Admin navigation">
            {navigation.map(([key, href, icon, label]) => {
              const selected = key === active;
              return (
                <Link key={key} to={href} aria-current={selected ? 'page' : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 ${selected ? 'bg-surface-container-high font-medium text-on-surface shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]' : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'}`}
                  onClick={() => setMenuOpen(false)}>
                  <Icon className="text-[20px]">{icon}</Icon><span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="space-y-1 border-t border-white/5 p-2">
          <Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"><Icon className="text-[18px]">open_in_new</Icon><span>View site</span></Link>
          <button id="admin-logout" disabled={logoutBusy} onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-error transition-colors hover:bg-error-container/20" type="button"><Icon className="text-[18px]">logout</Icon><span>Sign out</span></button>
        </div>
      </aside>
      {menuOpen && <button className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] md:hidden" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className="min-h-screen md:pl-64">
        <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between bg-surface-container-lowest/90 px-4 shadow-[0_1px_8px_rgba(0,0,0,0.12)] backdrop-blur-xl md:left-64 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button id="admin-menu-toggle" onClick={() => setMenuOpen((open) => !open)} className="flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container md:hidden" type="button" aria-label="Toggle navigation" aria-controls="admin-sidebar" aria-expanded={menuOpen}><Icon>menu</Icon></button>
            <div className="flex min-w-0 items-center gap-2 text-sm"><span className="hidden text-on-surface-variant sm:inline">Admin</span><span className="hidden text-outline-variant sm:inline">/</span><span id="admin-page-heading" className="truncate font-medium text-on-surface">{pageHeadings[page] || pageHeadings.dashboard}</span></div>
          </div>
          <div className="flex items-center gap-3">
            <label className="relative hidden lg:block"><Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-outline">search</Icon><input id="admin-search" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} className="w-64 rounded-lg bg-surface-container-low py-2 pl-9 pr-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-1 focus:ring-secondary" type="search" placeholder="Search this page..." aria-label="Search this page" /></label>
            <span className="hidden items-center gap-2 rounded-full bg-surface-container-low px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-secondary xl:flex"><span className="h-2 w-2 animate-pulse rounded-full bg-secondary" />Core online</span>
            <div className="admin-notification-wrap">
              <button id="admin-notifications" type="button" aria-label={`Notifications, ${unreadCount} unread`} aria-expanded={notificationsOpen} aria-controls="admin-notification-panel" onClick={() => setNotificationsOpen((open) => !open)} className="admin-icon-button">
                <Icon>notifications</Icon>{unreadCount > 0 && <span className="admin-notification-count" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
              </button>
              {notificationsOpen && <section className="admin-notification-panel" id="admin-notification-panel" aria-label="Notifications">
                <div className="admin-notification-heading"><div><strong>Notifications</strong><span>{unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}</span></div>{unreadCount > 0 && <button type="button" className="admin-notification-action" onClick={async () => { await api('notifications/read-all', { method: 'POST' }); await loadNotifications(); setToast('All notifications marked as read'); }}>Mark all read</button>}</div>
                <div className="admin-notification-list">
                  {notifications.length ? notifications.map((item) => <button key={item.id} type="button" onClick={() => markNotificationRead(item.id)} className={`admin-notification-item${item.read_at ? ' is-read' : ' is-unread'}`}>
                    <span className="admin-notification-copy"><strong>{item.data?.title || 'SmartCoach update'}</strong><span>{item.data?.message}</span><time dateTime={item.created_at}>{formatDate(item.created_at, { dateStyle: 'medium', timeStyle: 'short' })}</time></span>{!item.read_at && <span className="admin-notification-dot" aria-label="Unread" />}
                  </button>) : <div className="admin-notification-empty"><Icon>notifications_none</Icon><strong>No notifications yet</strong><span>Platform updates will show up here.</span></div>}
                </div>
              </section>}
            </div>
            <div className="flex items-center gap-2 border-l border-outline-variant/30 pl-3"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-on-primary"><Icon className="text-[18px]">person</Icon></span><span id="admin-user-name" className="hidden max-w-32 truncate text-sm sm:block">{admin?.name || 'Admin'}</span></div>
          </div>
        </header>
        <main id="admin-content" className="min-h-screen pt-16">
          <div className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-10">
            {message && <p id="admin-global-message" className="admin-global-message mb-5 rounded-xl border px-4 py-3 text-sm" role="alert">{message}</p>}
            {children}
          </div>
        </main>
        <GlobalFooter className="admin-global-footer mx-6" />
      </div>
      <Toast message={toast} onDismiss={() => setToast('')} />
    </div>
  );
}
