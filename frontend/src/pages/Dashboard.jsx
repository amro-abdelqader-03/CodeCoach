import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiMessage, responseData, storageUrl } from '../shared/api.js';
import { Badge, LinkButton } from '../components/Ui.jsx';
import { formatDate } from '../shared/format.js';

const metrics = [
  ['user_count', 'Users', 'Registered accounts', 'group'],
  ['challenge_count', 'Challenges', 'In the library', 'code_blocks'],
  ['appointment_count', 'Appointments', 'Scheduled sessions', 'event'],
  ['item_count', 'Shop items', 'Available rewards', 'shopping_bag'],
];

function RecentAppointments({ appointments }) {
  if (!appointments.length) return <li className="px-5 py-4 text-sm text-on-surface-variant">No appointments have been recorded yet.</li>;
  return appointments.map((appointment) => {
    const status = String(appointment.status || 'unknown').replaceAll('_', ' ');
    return <li key={appointment.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="truncate text-sm font-medium">{appointment.user?.name || 'Learner'} with {appointment.evaluator?.name || 'Evaluator'}</p><p className="mt-1 text-xs text-on-surface-variant">{formatDate(appointment.start_date, { dateStyle: 'medium', timeStyle: 'short' })}</p></div><Badge variant={appointment.status === 'completed' ? 'accent' : ''}>{status}</Badge></li>;
  });
}

function RecentUsers({ users }) {
  if (!users.length) return <li className="px-5 py-4 text-sm text-on-surface-variant">No learner accounts have been created yet.</li>;
  return users.map((user) => <li key={user.id} className="flex items-center gap-3 px-5 py-4">{user.profile_pic ? <img aria-hidden="true" className="h-9 w-9 shrink-0 rounded-full border border-white/10 object-cover" src={storageUrl(user.profile_pic)} alt="" /> : <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container-high text-xs font-semibold text-secondary">{String(user.name || 'U').slice(0, 2).toUpperCase()}</span>}<div className="min-w-0 flex-1"><p className="truncate text-sm">{user.name || 'Learner'} joined the platform</p><p className="mt-0.5 truncate text-xs text-on-surface-variant">{user.email || ''}</p></div><time className="shrink-0 text-xs text-on-surface-variant" dateTime={user.created_at || undefined}>{formatDate(user.created_at)}</time></li>);
}

function PlatformTotalsChart({ data }) {
  const maximum = Math.max(1, ...metrics.map(([key]) => Number(data?.[key] || 0)));

  return <section className="admin-panel p-5" aria-labelledby="platform-totals-heading">
    <h2 id="platform-totals-heading" className="admin-panel-title">Platform totals</h2>
    <p className="admin-panel-copy">Current totals across the main sections.</p>
    <div className="mt-5 space-y-4" role="img" aria-label="Bar chart of users, challenges, appointments, and shop items">
      {metrics.map(([key, label, , icon], index) => {
        const value = Number(data?.[key] || 0);
        const colors = ['#7bd0ff', '#adc6ff', '#b4c5ff', '#00a6e0'];
        return <div key={key}>
          <div className="mb-1 flex justify-between gap-3 text-sm">
            <span className="flex items-center gap-2"><span className="material-symbols-outlined text-base text-secondary" aria-hidden="true">{icon}</span>{label}</span>
            <span className="font-label-mono">{new Intl.NumberFormat().format(value)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
            <div className="h-full rounded-full" style={{ width: `${value ? Math.max(2, value / maximum * 100) : 0}%`, backgroundColor: colors[index] }} />
          </div>
        </div>;
      })}
    </div>
  </section>;
}

function AppointmentStatusChart({ appointments }) {
  const colors = ['#7bd0ff', '#adc6ff', '#b4c5ff', '#ffb4ab'];
  const statuses = Object.entries(appointments.reduce((counts, appointment) => {
    const status = String(appointment.status || 'unknown').replaceAll('_', ' ');
    counts[status] = (counts[status] || 0) + 1;
    return counts;
  }, {}));
  const total = appointments.length;

  return <section className="admin-panel p-5" aria-labelledby="appointment-status-heading">
    <h2 id="appointment-status-heading" className="admin-panel-title">Recent appointment status</h2>
    <p className="admin-panel-copy">Status of the {total} appointments returned with this overview.</p>
    {total ? <>
      <div className="mt-6 flex h-4 overflow-hidden rounded-full bg-surface-container-high" role="img" aria-label={`Appointment status chart with ${total} appointments`}>
        {statuses.map(([status, count], index) => <div key={status} title={`${status}: ${count}`} style={{ width: `${count / total * 100}%`, backgroundColor: colors[index % colors.length] }} />)}
      </div>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {statuses.map(([status, count], index) => <li key={status} className="flex items-center justify-between gap-3 text-sm">
          <span className="flex items-center gap-2 capitalize"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />{status}</span>
          <span className="font-label-mono">{count}</span>
        </li>)}
      </ul>
    </> : <p className="mt-8 text-sm text-on-surface-variant">No appointments are available for the chart yet.</p>}
  </section>;
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    api('dashboard').then((response) => {
      if (current) setData(responseData(response));
    }).catch((requestError) => {
      if (current) setError(apiMessage(requestError));
    });
    return () => { current = false; };
  }, []);

  return <div className="admin-page" data-admin-dashboard>
    <section className="admin-page-header">
      <div><p className="admin-eyebrow">{formatDate(new Date(), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p><h1 className="admin-page-heading">Platform overview</h1><p className="admin-page-description">Here’s a quick look at how Smart Coach is doing.</p></div>
      <LinkButton to="/admin/reports" variant="primary"><span className="material-symbols-outlined text-[18px]" aria-hidden="true">bar_chart</span>View reports</LinkButton>
    </section>
    {error && <p className="rounded-xl border border-error/20 bg-error-container/20 px-4 py-3 text-sm text-error" role="alert">{error}</p>}
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Platform overview">
      {metrics.map(([key, label, copy, icon]) => <article className="admin-stat-card admin-stat-card--compact" key={key}><div className="flex items-start justify-between gap-3"><div><p className="text-sm text-on-surface-variant">{label}</p><p className="mt-2 text-2xl font-semibold" aria-live="polite">{data ? new Intl.NumberFormat().format(Number(data[key] ?? 0)) : '—'}</p></div><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container-high text-secondary"><span className="material-symbols-outlined text-lg" aria-hidden="true">{icon}</span></span></div><p className="mt-2 text-xs text-on-surface-variant">{copy}</p></article>)}
    </section>
    <section className="grid gap-5 xl:grid-cols-2" aria-label="Dashboard charts">
      <PlatformTotalsChart data={data} />
      <AppointmentStatusChart appointments={Array.isArray(data?.appointments) ? data.appointments : []} />
    </section>
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="admin-panel" aria-labelledby="appointments-heading"><div className="admin-panel-header"><div><h2 id="appointments-heading" className="font-headline-sm text-headline-sm font-semibold">Recent appointments</h2><p className="mt-1 text-sm text-on-surface-variant">Latest peer review sessions from the API.</p></div><Link to="/admin/appointments" className="text-sm font-medium text-secondary transition hover:text-primary">All appointments</Link></div><ul className="divide-y divide-white/5" aria-live="polite" aria-busy={!data}>{data ? <RecentAppointments appointments={Array.isArray(data.appointments) ? data.appointments : []} /> : <li className="px-5 py-4 text-sm text-on-surface-variant">{error ? 'Appointments could not be loaded.' : 'Loading appointments…'}</li>}</ul></section>
      <section className="admin-panel" aria-labelledby="activity-heading"><div className="admin-panel-header"><div><h2 id="activity-heading" className="font-headline-sm text-headline-sm font-semibold">Recent activity</h2><p className="mt-1 text-sm text-on-surface-variant">Latest learner accounts from the API.</p></div><Link to="/admin/users" className="text-sm font-medium text-secondary transition hover:text-primary">All users</Link></div><ul className="divide-y divide-white/5" aria-live="polite" aria-busy={!data}>{data ? <RecentUsers users={Array.isArray(data.recent_users) ? data.recent_users : []} /> : <li className="px-5 py-4 text-sm text-on-surface-variant">{error ? 'Recent users could not be loaded.' : 'Loading users…'}</li>}</ul></section>
    </div>
  </div>;
}
