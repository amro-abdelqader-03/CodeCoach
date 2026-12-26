import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiMessage, userApi } from "../shared/api.js";
import { Alert, PasswordInput } from "./UserUi.jsx";
import { useUser } from "./UserContext.js";
import { BrandLogo } from "../landing/BrandLogo.jsx";

export function LoginPage() {
  const {
    setUser
  } = useUser();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const result = await userApi('login', {
        method: 'POST',
        data: Object.fromEntries(form)
      });
      setUser(result.user);
      navigate('/profile');
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return <AuthForm title="Welcome back" copy="Sign in to pick up where you left off." onSubmit={submit} error={error} busy={busy} submit="Sign in" />;
}

export function RegisterPage() {
  const {
    setUser
  } = useUser();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const result = await userApi('register', {
        method: 'POST',
        data: Object.fromEntries(form)
      });
      setUser(result.user);
      navigate('/profile');
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return <AuthForm title="Create your account" copy="Join the community and start building." onSubmit={submit} error={error} busy={busy} submit="Create account" register />;
}

function AuthForm({
  title,
  copy,
  onSubmit,
  error,
  busy,
  submit,
  register
}) {
  return <section className="user-auth"><BrandLogo className="user-auth-brand" /><p className="user-eyebrow">Smart Coach account</p><h1>{title}</h1><p>{copy}</p><Alert>{error}</Alert><form className="user-form" onSubmit={onSubmit}>{register && <label>Your name<input name="name" autoComplete="name" required maxLength="255" /></label>}<label>Email address<input name="email" type="email" autoComplete="email" required /></label><label>Password<PasswordInput name="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : undefined} /></label>{register && <label>Confirm password<PasswordInput name="password_confirmation" autoComplete="new-password" required minLength="8" /></label>}<button className="user-button" disabled={busy}>{busy ? 'Please wait…' : submit}</button></form><p className="user-auth-foot">{register ? <>Already have an account? <Link to="/login">Sign in</Link></> : <>New to Smart Coach? <Link to="/register">Create an account</Link></>}</p><p className="user-auth-foot">Administrator? <Link to="/admin/login">Sign in to admin</Link></p></section>;
}
