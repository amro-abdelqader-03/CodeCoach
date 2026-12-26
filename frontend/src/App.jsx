import { useEffect, useState } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useOutletContext } from 'react-router-dom';
import { api, apiMessage, getAdminToken, responseData } from './shared/api.js';
import AdminLayout from './components/AdminLayout.jsx';
import LoginPage from './pages/Login.jsx';
import DashboardPage from './pages/Dashboard.jsx';
import EvaluationsPage from './pages/Evaluations.jsx';
import ReportsPage from './pages/Reports.jsx';
import SettingsPage from './pages/Settings.jsx';
import { AppointmentsPage, ChallengesPage, ShopItemsPage, UsersPage } from './pages/Lists.jsx';
import { ChallengeDetailsPage, RecordDetailsPage } from './pages/Details.jsx';
import { AppointmentFormPage, ChallengeFormPage, ShopItemFormPage, UserFormPage } from './pages/Forms.jsx';
import UserApp from './user/UserApp.jsx';
import { useAdminUi } from './store.js';

const adminPages = [
  ['dashboard', '/admin/dashboard', DashboardPage],
  ['users', '/admin/users', UsersPage],
  ['user-form', '/admin/users/form', UserFormPage],
  ['challenges', '/admin/challenges', ChallengesPage],
  ['challenge-form', '/admin/challenges/form', ChallengeFormPage],
  ['challenge-show', '/admin/challenges/details', ChallengeDetailsPage],
  ['appointments', '/admin/appointments', AppointmentsPage],
  ['appointment-form', '/admin/appointments/form', AppointmentFormPage],
  ['shop-items', '/admin/shop-items', ShopItemsPage],
  ['item-form', '/admin/shop-items/form', ShopItemFormPage],
  ['record', '/admin/records/details', RecordDetailsPage],
  ['evaluations', '/admin/evaluations', EvaluationsPage],
  ['reports', '/admin/reports', ReportsPage],
  ['settings', '/admin/settings', SettingsPage],
];

const pageTitles = {
  dashboard: 'Dashboard',
  users: 'Users',
  'user-form': 'User account',
  challenges: 'Challenges',
  'challenge-form': 'Challenge',
  'challenge-show': 'Challenge details',
  appointments: 'Appointments',
  'appointment-form': 'Appointment',
  'shop-items': 'Shop items',
  'item-form': 'Shop item',
  record: 'Record details',
  evaluations: 'Evaluations',
  reports: 'Reports',
  settings: 'Settings',
};

const legacyRoutes = [
  ['/admin/dashboard.html', '/admin/dashboard'],
  ['/admin/users.html', '/admin/users'],
  ['/admin/user-form.html', '/admin/users/form'],
  ['/admin/challenges.html', '/admin/challenges'],
  ['/admin/challenge-form.html', '/admin/challenges/form'],
  ['/admin/challenge-show.html', '/admin/challenges/details'],
  ['/admin/appointments.html', '/admin/appointments'],
  ['/admin/appointment-form.html', '/admin/appointments/form'],
  ['/admin/shop-items.html', '/admin/shop-items'],
  ['/admin/item-form.html', '/admin/shop-items/form'],
  ['/admin/record.html', '/admin/records/details'],
  ['/admin/evaluations.html', '/admin/evaluations'],
  ['/admin/reports.html', '/admin/reports'],
  ['/admin/settings.html', '/admin/settings'],
];

function RequireAdmin() {
  const [session, setSession] = useState({ loading: true, admin: null, message: '' });

  useEffect(() => {
    let current = true;
    const expireSession = () => {
      if (current) setSession({ loading: false, admin: null, message: '' });
    };

    window.addEventListener('admin:unauthorized', expireSession);
    if (!getAdminToken()) {
      setSession({ loading: false, admin: null, message: '' });
    } else {
      api('me').then((response) => {
        if (current) setSession({ loading: false, admin: responseData(response), message: '' });
      }).catch((error) => {
        if (!current) return;
        const expired = [401, 403].includes(error?.response?.status);
        setSession({ loading: false, admin: expired ? null : {}, message: expired ? '' : apiMessage(error) });
      });
    }

    return () => {
      current = false;
      window.removeEventListener('admin:unauthorized', expireSession);
    };
  }, []);

  if (session.loading) return <main className="min-h-screen bg-background" aria-label="Loading admin workspace" />;
  if (!session.admin) return <Navigate to="/admin/login" replace />;
  return <Outlet context={session} />;
}

function AdminScreen({ page, Component }) {
  const { admin, message: authMessage } = useOutletContext();
  const { setMessage } = useAdminUi();
  useEffect(() => { if (authMessage) setMessage(authMessage); }, [authMessage, setMessage]);

  return <AdminLayout page={page} admin={admin}><Component /></AdminLayout>;
}

export default function App() {
  const location = useLocation();

  useEffect(() => {
    if (!location.pathname.startsWith('/admin')) return;
    const currentPage = adminPages.find(([, path]) => path === location.pathname)?.[0];
    document.title = location.pathname === '/admin/login'
      ? 'Admin sign in · Smart Coach'
      : `${pageTitles[currentPage] || 'Admin'} · Smart Coach`;
  }, [location.pathname]);

  return <Routes>
    <Route path="/admin/login" element={<LoginPage />} />
    <Route path="/admin" element={<RequireAdmin />}>
      <Route index element={<Navigate to="dashboard" replace />} />
      {adminPages.map(([page, path, Component]) => (
        <Route key={page} path={path.replace('/admin/', '')} element={<AdminScreen page={page} Component={Component} />} />
      ))}
    </Route>
    <Route path="/login.html" element={<Navigate to="/admin/login" replace />} />
    {legacyRoutes.map(([oldPath, newPath]) => (
      <Route key={oldPath} path={oldPath} element={<Navigate to={newPath} replace />} />
    ))}
    <Route path="/*" element={<UserApp />} />
  </Routes>;
}
