# Stripe Test Mode setup

The Premium plan uses Stripe Checkout in subscription mode at **$20 USD per month**. Laravel creates the Checkout Session and keeps the secret key server-side. Premium is enabled only after a signed Stripe webhook confirms a paid subscription event.

## Environment

In `backend/.env`, add your Stripe **test mode** values. Do not use `pk_live_` or `sk_live_` values.

```dotenv
STRIPE_KEY=pk_test_...
STRIPE_SECRET=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173
```

`STRIPE_KEY` is retained as public-key configuration, while this hosted Checkout flow does not send it to the browser. `STRIPE_SECRET` is only read by Laravel. Restart/reload Laravel configuration after editing the environment:

```powershell
php artisan config:clear
php artisan migrate
```

The migration adds subscription status and Stripe identifiers to `users`, plus an event-id table for webhook idempotency. It does not reset or delete application data.

## Local webhook forwarding

Install and authenticate the Stripe CLI with a Stripe account that has test data enabled. From a separate terminal, forward events to Laravel:

```powershell
stripe listen --forward-to http://localhost:8000/api/webhooks/stripe
```

Copy the `whsec_...` value printed by that command into `STRIPE_WEBHOOK_SECRET`, then clear Laravel configuration again. Keep the listener running during Checkout. The forwarding secret is specific to the listener and may differ from a Dashboard webhook endpoint secret.

## End-to-end check

1. Start Laravel at `http://localhost:8000`, the frontend at `http://localhost:5173`, and the Stripe CLI listener above.
2. Add the three `pk_test_`, `sk_test_`, and listener `whsec_` values to `backend/.env`.
3. Sign in to SmartCoach and select **Get Premium**. Laravel creates a Stripe subscription Checkout Session and redirects to Stripe.
4. Use `4242 4242 4242 4242`, a future expiration date, any three-digit CVC, and a valid ZIP code.
5. Stripe redirects to `/billing/success`. That page checks the subscription status while the signed webhook is processed. Premium access is not granted by the redirect itself.
6. Confirm the signed `checkout.session.completed` and subscription events appear in the Stripe CLI output. The account should then report an active Premium plan.
7. To verify cancellation, use **Cancel at period end** on the Premium card. Access remains until Stripe’s period end; a signed subscription deletion/expiration event returns the account to Free.

Checkout cancellation returns to `/billing/cancelled`. Stripe handles declined cards in Checkout; `invoice.payment_failed` marks the account `past_due` and removes Premium access. The account can open Stripe’s billing portal to update the payment method. Repeated webhook event IDs are recorded once.

The local webhook URL is `http://localhost:8000/api/webhooks/stripe`. In a deployed environment, register the same route as a Stripe webhook endpoint and use the endpoint’s signing secret in that environment only. Enable Stripe Billing Portal in the test-mode dashboard if you want the in-app **Manage billing** action to let users update a failed payment method.
