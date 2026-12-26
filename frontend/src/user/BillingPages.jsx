import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiMessage, userApi } from '../shared/api.js';
import { Alert, Heading } from './UserUi.jsx';
import { useUser } from './UserContext.js';

export function BillingSuccessPage() {
  const [state, setState] = useState({ status: 'loading', subscription: null, error: '' });
  const { setUser } = useUser();

  useEffect(() => {
    let live = true;
    const sessionId = new URLSearchParams(window.location.search).get('session_id');
    async function verify() {
      if (!sessionId) {
        setState({ status: 'error', subscription: null, error: 'Stripe did not return a Checkout Session ID. Your plan has not changed.' });
        return;
      }
      try {
        const response = await userApi('billing/verify-checkout', {
          method: 'POST',
          data: { session_id: sessionId },
        });
        if (!live) return;
        setUser(response.user);
        setState({ status: 'success', subscription: response.subscription, error: '' });
      } catch (error) {
        if (!live) return;
        setState({ status: 'error', subscription: null, error: apiMessage(error) || 'Stripe could not verify this checkout. Your plan has not changed.' });
      }
    }
    verify();
    return () => { live = false; };
  }, []);

  const active = state.status === 'success' && state.subscription?.plan === 'premium';
  return <section className="user-content billing-result-page">
    {active ? <>
      <Heading eyebrow="Secure checkout" title="Premium is active" copy="Your payment was verified by Stripe and Premium access is ready." />
      <p className="user-card billing-result-success" role="status">AI Coach and your Premium learning features are now available.</p>
      <Link className="user-button" to="/profile">Continue to your account</Link>
    </> : state.status === 'error' ? <>
      <Heading eyebrow="Secure checkout" title="We couldn’t verify this checkout" copy="Your plan has not changed. You can return to Plans or contact support if you were charged." />
      <Alert>{state.error}</Alert>
      <Link className="user-button" to="/#pricing">Return to Plans</Link>
    </> : <div className="billing-verification" role="status" aria-label="Verifying Stripe checkout"><span className="billing-verification__spinner" aria-hidden="true" /></div>}
  </section>;
}

export function BillingCancelledPage() {
  return <section className="user-content billing-result-page">
    <Heading eyebrow="Secure checkout" title="Checkout cancelled" copy="Your plan was not changed. You can return to the plans whenever you’re ready." />
    <Link className="user-button" to="/#pricing">Return to plans</Link>
  </section>;
}
