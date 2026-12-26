import { useEffect, useRef } from 'react';

export default function Toast({ message, onDismiss }) {
  const dismissRef = useRef(onDismiss);

  useEffect(() => { dismissRef.current = onDismiss; }, [onDismiss]);
  useEffect(() => {
    if (!message) return undefined;
    const timer = window.setTimeout(() => dismissRef.current?.(), 2800);
    return () => window.clearTimeout(timer);
  }, [message]);

  if (!message) return null;
  return <div className="smart-toast" role="status" aria-live="polite">
    <span className="smart-toast-icon material-symbols-outlined" aria-hidden="true">check_circle</span>
    <span className="smart-toast-message">{message}</span>
    <button type="button" className="smart-toast-dismiss" onClick={onDismiss} aria-label="Dismiss notification">close</button>
  </div>;
}
