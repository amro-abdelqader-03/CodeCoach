import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiMessage, storageUrl, userApi } from "../shared/api.js";
import challengeFallbackCover from "../assets/challenge-cover-fallback.svg";

export function useRequest(path, pollMs = 0) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: ''
  });
  useEffect(() => {
    let live = true;
    const load = () => userApi(path).then(data => live && setState({
      data,
      loading: false,
      error: ''
    })).catch(error => live && setState(current => ({
      ...current,
      loading: false,
      error: apiMessage(error)
    })));
    load();
    const timer = pollMs ? window.setInterval(load, pollMs) : null;
    return () => {
      live = false;
      if (timer) window.clearInterval(timer);
    };
  }, [path, pollMs]);
  return state;
}

export function Alert({
  children,
  good = false
}) {
  return children ? <p className={`user-alert${good ? ' user-alert--good' : ''}`} role={good ? 'status' : 'alert'}>{children}</p> : null;
}

export function PasswordInput({ name = 'password', autoComplete = 'current-password', required = false, minLength, className = '', inputClassName = '' }) {
  const [visible, setVisible] = useState(false);
  return <span className={`password-input-wrap${className ? ` ${className}` : ''}`}>
    <input className={inputClassName} name={name} type={visible ? 'text' : 'password'} autoComplete={autoComplete} required={required} minLength={minLength} />
    <button className="password-toggle" type="button" onClick={() => setVisible((value) => !value)} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>
      <span className="material-symbols-outlined" aria-hidden="true">{visible ? 'visibility_off' : 'visibility'}</span>
    </button>
  </span>;
}

export function Heading({
  eyebrow,
  title,
  copy,
  action
}) {
  return <header className="user-page-heading"><div><p className="user-eyebrow">{eyebrow}</p><h1>{title}</h1>{copy && <p>{copy}</p>}</div>{action}</header>;
}

export function ChallengeCard({
  challenge
}) {
  return <article className="user-challenge-card"><Link to={`/challenges/${challenge.id}`} className="user-challenge-image"><img src={challenge.image ? storageUrl(challenge.image) : challengeFallbackCover} alt="" onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = challengeFallbackCover; }} /><span>{challenge.difficulty}</span></Link><div className="user-challenge-card__body"><p className="user-eyebrow">{challenge.user?.name || 'Smart Coach'} · {challenge.tasks?.length || 0} tasks</p><h3><Link to={`/challenges/${challenge.id}`}>{challenge.title}</Link></h3><p>{challenge.description}</p><Link className="user-inline-link" to={`/challenges/${challenge.id}`}>Explore challenge →</Link></div></article>;
}
