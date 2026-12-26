import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, apiMessage, clearAdminToken, getAdminToken, setAdminToken } from '../shared/api.js';
import { BrandLogo } from '../landing/BrandLogo.jsx';
import GlobalFooter from '../landing/GlobalFooter.jsx';
import { Icon } from '../components/Ui.jsx';
import { PasswordInput } from '../user/UserUi.jsx';

export default function LoginPage() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!getAdminToken()) return undefined;
    let current = true;
    api('me', { method: 'GET' }).then((response) => {
      if (response?.data?.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
        return;
      }
      clearAdminToken();
    }).catch((requestError) => {
      if (current && !requestError?.response) setStatus(apiMessage(requestError));
    });
    return () => { current = false; };
  }, [navigate]);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(form.elements.namedItem('email')?.value || '').trim();
    const password = String(form.elements.namedItem('password')?.value || '');
    setError('');
    setStatus('');
    if (!email || !password) {
      setError('Enter your admin email and password.');
      return;
    }
    setBusy(true);
    clearAdminToken();
    try {
      const result = await api('login', {
        method: 'POST',
        data: { email, password, device_name: 'smart-coach-admin-web' },
      });
      if (!result.token) {
        setError('The server did not return an admin access token.');
        return;
      }
      setAdminToken(result.token);
      setStatus('Signed in. Opening the admin dashboard…');
      navigate('/admin/dashboard', { replace: true });
    } catch (requestError) {
      setError(apiMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return <div className="admin-auth-shell"><main className="admin-login-page">
    <section className="admin-login-card" aria-labelledby="admin-login-title">
      <BrandLogo className="admin-login-brand" />
      <p className="admin-eyebrow">Administrator workspace</p><h1 id="admin-login-title" className="admin-page-heading">Welcome back</h1><p className="admin-page-description">Sign in with your administrator account to continue.</p>
      <form className="admin-login-form" method="post" onSubmit={submit}>
        {error && <p className="admin-login-error" role="alert">{error}</p>}
        <label className="admin-form-field"><span className="admin-form-label">Email address</span><input className="form-control" type="email" name="email" autoComplete="username" inputMode="email" required /></label>
        <label className="admin-form-field"><span className="admin-form-label">Password</span><PasswordInput inputClassName="form-control" name="password" autoComplete="current-password" required /></label>
        <button className="admin-button admin-button--primary admin-login-submit" type="submit" disabled={busy}><span>{busy ? 'Signing in…' : 'Sign in'}</span><Icon>arrow_forward</Icon></button>
        <p className="admin-login-status" role="status" aria-live="polite">{status}</p>
      </form>
      <Link className="admin-login-back" to="/">Return to Smart Coach</Link>
    </section>
  </main><GlobalFooter className="admin-login-footer" /></div>;
}
