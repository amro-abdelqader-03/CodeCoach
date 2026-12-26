import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiMessage, responseData } from '../shared/api.js';
import { Page, Panel } from '../components/Ui.jsx';
import { useAdminUi } from '../store.js';

export default function SettingsPage() {
  const { setMessage } = useAdminUi();
  const [settings, setSettings] = useState(null);
  useEffect(() => {
    let current = true;
    api('settings').then((response) => {
      if (current) setSettings(responseData(response));
    }).catch((error) => {
      if (current) setMessage(apiMessage(error));
    });
    return () => { current = false; };
  }, [setMessage]);

  return <Page>
    <section className="admin-page-header"><div><p className="admin-eyebrow">Workspace</p><h1 className="admin-page-heading">Settings</h1><p className="admin-page-description">Manage organization details, notifications, and platform preferences.</p></div></section>
    <div className="grid gap-6 xl:grid-cols-[220px_1fr]">
      <nav className="flex gap-2 overflow-x-auto xl:flex-col" aria-label="Settings sections"><a href="#general" className="whitespace-nowrap rounded-lg border border-white/10 bg-surface-container-high px-4 py-3 text-sm font-medium text-on-surface">General</a><a href="#notifications" className="whitespace-nowrap rounded-lg px-4 py-3 text-sm text-on-surface-variant transition hover:bg-surface-container-high">Notifications</a><a href="#security" className="whitespace-nowrap rounded-lg px-4 py-3 text-sm text-on-surface-variant transition hover:bg-surface-container-high">Security</a><a href="#team" className="whitespace-nowrap rounded-lg px-4 py-3 text-sm text-on-surface-variant transition hover:bg-surface-container-high">Team access</a></nav>
      <div className="space-y-6">
        <Panel id="general" className="p-5 sm:p-6"><div className="mb-5 border-b border-white/10 pb-4"><h2 className="admin-panel-title">General information</h2><p className="admin-panel-copy">Workspace details supplied by the server.</p></div><div className="admin-form-grid"><label className="admin-form-field"><span className="admin-form-label">Workspace name</span><input className="form-control" value={settings?.workspace_name || ''} readOnly /></label><label className="admin-form-field"><span className="admin-form-label">Support email</span><input className="form-control" value={settings?.support_email || ''} readOnly /></label></div><p className="form-help mt-4">These values are managed in the server configuration.</p></Panel>
        <Panel id="notifications" className="p-5 sm:p-6"><div className="mb-4"><h2 className="admin-panel-title">Notifications</h2><p className="admin-panel-copy">Choose which platform events admins receive.</p></div><div className="divide-y divide-white/5">{[['New user registrations', 'Get notified when a member joins.'], ['Evaluation flags', 'Get notified when an audit needs manual review.'], ['Appointment updates', 'Get notified about bookings and cancellations.']].map(([label, description]) => <label key={label} className="flex cursor-pointer items-center justify-between gap-4 py-4"><span><span className="block text-sm font-medium">{label}</span><span className="mt-1 block text-xs text-on-surface-variant">{description}</span></span><input className="h-4 w-4 accent-sky-400" type="checkbox" defaultChecked /></label>)}</div></Panel>
        <Panel id="security" className="p-5 sm:p-6"><div className="mb-4"><h2 className="admin-panel-title">Security</h2><p className="admin-panel-copy">Workspace session and access controls.</p></div><div className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-surface-container p-4 sm:flex-row sm:items-center"><div><p className="font-medium">Require two-factor authentication</p><p className="mt-1 text-xs text-on-surface-variant">Ask admins to use an authenticator when signing in.</p></div><input className="h-4 w-4 accent-sky-400" type="checkbox" defaultChecked aria-label="Require two-factor authentication" /></div><div id="team" className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-surface-container p-4"><div><p className="font-medium">Administrator access</p><p className="mt-1 text-xs text-on-surface-variant">Manage administrator accounts from Users.</p></div><Link className="admin-link-button admin-link-button--secondary admin-link-button--small" to="/admin/users">Manage team</Link></div></Panel>
      </div>
    </div>
  </Page>;
}
