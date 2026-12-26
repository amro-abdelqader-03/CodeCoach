<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class BillingController extends Controller
{
    public function checkout(Request $request): JsonResponse
    {
        $secret = $this->testSecret();
        if ($secret === null) {
            return response()->json(['message' => 'Stripe Test Mode is not configured. Ask an administrator to set the Stripe test keys in Laravel.'], 503);
        }

        $frontend = rtrim((string) config('app.frontend_url'), '/');
        $payload = [
            'mode' => 'subscription',
            'allowed_payment_method_types' => ['card'],
            'line_items' => [[
                'quantity' => 1,
                'price_data' => [
                    'currency' => 'usd',
                    'unit_amount' => 2000,
                    'recurring' => ['interval' => 'month'],
                    'product_data' => ['name' => 'SmartCoach Premium'],
                ],
            ]],
            'success_url' => $frontend.'/billing/success?session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => $frontend.'/billing/cancelled',
            'metadata' => ['user_id' => (string) $request->user('user')->id, 'plan' => 'premium'],
            'subscription_data' => ['metadata' => ['user_id' => (string) $request->user('user')->id, 'plan' => 'premium']],
        ];
        try {
            return DB::transaction(function () use ($request, $secret, $frontend, $payload): JsonResponse {
                $user = User::query()->lockForUpdate()->findOrFail($request->user('user')->id);
                if ($user->hasPremiumAccess() || in_array($user->subscription_status, ['past_due', 'incomplete', 'unpaid', 'paused'], true)) {
                    return response()->json(['message' => 'An existing Premium subscription needs to be managed before starting another checkout.'], 409);
                }

                if ($user->stripe_checkout_session_id) {
                    $existing = Http::acceptJson()->withToken($secret)->timeout(15)
                        ->get('https://api.stripe.com/v1/checkout/sessions/'.rawurlencode($user->stripe_checkout_session_id));
                    if (! $existing->successful()) {
                        return response()->json(['message' => 'The existing checkout could not be checked with Stripe. Please try again shortly.'], 502);
                    }
                    if ($existing->json('status') === 'open' && is_string($existing->json('url'))) {
                        return response()->json(['checkout_url' => $existing->json('url'), 'reused' => true]);
                    }
                    if ($existing->json('status') === 'complete') {
                        return response()->json(['message' => 'This checkout has already completed. Return to SmartCoach to verify its status.'], 409);
                    }
                    $user->update(['stripe_checkout_session_id' => null]);
                }

                $payload['customer'] = $user->stripe_customer_id;
                if (! $user->stripe_customer_id) {
                    $payload['customer_email'] = $user->email;
                    unset($payload['customer']);
                }

                $response = Http::asForm()->acceptJson()->withToken($secret)
                    ->withHeaders(['Idempotency-Key' => 'smartcoach-premium-'.$user->id.'-'.bin2hex(random_bytes(12))])
                    ->timeout(15)
                    ->post('https://api.stripe.com/v1/checkout/sessions', $payload);

                if (! $response->successful() || ! is_string($response->json('url')) || ! is_string($response->json('id'))) {
                    return response()->json(['message' => $response->json('error.message') ?: 'Stripe could not start checkout. Please try again.'], 502);
                }

                $user->update(['stripe_checkout_session_id' => $response->json('id')]);

                return response()->json(['checkout_url' => $response->json('url'), 'reused' => false]);
            });
        } catch (\Throwable $exception) {
            report($exception);

            return response()->json(['message' => 'Stripe Checkout could not be reached. Please try again shortly.'], 502);
        }
    }

    public function verifyCheckout(Request $request): JsonResponse
    {
        $data = $request->validate(['session_id' => ['required', 'string', 'max:255']]);
        $user = $request->user('user');
        if (! hash_equals((string) $user->stripe_checkout_session_id, $data['session_id'])) {
            return response()->json(['message' => 'This checkout session does not belong to your account.'], 403);
        }

        $secret = $this->testSecret();
        if ($secret === null) {
            return response()->json(['message' => 'Stripe Test Mode is not configured on the server.'], 503);
        }

        try {
            $response = Http::acceptJson()->withToken($secret)->timeout(15)
                ->get('https://api.stripe.com/v1/checkout/sessions/'.rawurlencode($data['session_id']), ['expand' => ['subscription']]);
        } catch (\Throwable $exception) {
            report($exception);

            return response()->json(['message' => 'Stripe could not verify this checkout right now. Your plan has not changed.'], 502);
        }

        if (! $response->successful()) {
            return response()->json(['message' => 'Stripe could not verify this checkout. Your plan has not changed.'], 422);
        }

        $session = $response->json();
        $sessionOwner = (string) ($session['metadata']['user_id'] ?? $session['client_reference_id'] ?? '');
        if (($session['id'] ?? null) !== $data['session_id'] || $sessionOwner !== (string) $user->id) {
            return response()->json(['message' => 'This checkout session does not belong to your account.'], 403);
        }
        if (($session['mode'] ?? null) !== 'subscription' || ($session['payment_status'] ?? null) !== 'paid') {
            return response()->json(['message' => 'Stripe has not confirmed a successful subscription payment. Your plan has not changed.'], 422);
        }

        $subscription = $session['subscription'] ?? null;
        if (! is_array($subscription) || ! is_string($subscription['id'] ?? null)) {
            return response()->json(['message' => 'Stripe did not return valid subscription details. Your plan has not changed.'], 422);
        }
        $status = (string) ($subscription['status'] ?? '');
        if (! in_array($status, ['active', 'trialing'], true)) {
            return response()->json(['message' => 'Stripe has not confirmed an active Premium subscription. Your plan has not changed.'], 422);
        }

        $updated = DB::transaction(function () use ($request, $data, $subscription, $session, $status): ?User {
            $lockedUser = User::query()->lockForUpdate()->findOrFail($request->user('user')->id);
            if (! hash_equals((string) $lockedUser->stripe_checkout_session_id, $data['session_id'])) {
                return null;
            }
            $periodEnd = $subscription['current_period_end'] ?? $subscription['cancel_at'] ?? null;
            $lockedUser->update([
                'plan' => 'premium',
                'subscription_status' => $status,
                'stripe_customer_id' => $this->stripeId($session['customer'] ?? null),
                'stripe_subscription_id' => $subscription['id'],
                'subscription_ends_at' => is_numeric($periodEnd) ? now()->setTimestamp((int) $periodEnd) : null,
                'subscription_cancel_at_period_end' => (bool) ($subscription['cancel_at_period_end'] ?? false),
            ]);

            return $lockedUser->fresh();
        });

        if (! $updated) {
            return response()->json(['message' => 'This checkout is no longer the current session for your account. Refresh Plans and try again.'], 409);
        }

        return response()->json([
            'subscription' => $this->subscriptionData($updated),
            'user' => $updated,
        ]);
    }

    public function cancel(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user->hasPremiumAccess() || ! $user->stripe_subscription_id) {
            return response()->json(['message' => 'There is no active Premium subscription to cancel.'], 409);
        }
        if ($user->subscription_cancel_at_period_end) {
            return response()->json(['message' => 'Your subscription is already set to cancel at the end of its billing period.', 'subscription' => $this->subscriptionData($user)]);
        }

        $secret = $this->testSecret();
        if ($secret === null) {
            return response()->json(['message' => 'Stripe Test Mode is not configured on the server.'], 503);
        }

        try {
            $response = Http::asForm()->acceptJson()->withToken($secret)->timeout(15)
                ->post('https://api.stripe.com/v1/subscriptions/'.rawurlencode($user->stripe_subscription_id), ['cancel_at_period_end' => 'true']);
        } catch (\Throwable $exception) {
            report($exception);

            return response()->json(['message' => 'Stripe could not update the subscription. Please try again shortly.'], 502);
        }

        if (! $response->successful()) {
            return response()->json(['message' => $response->json('error.message') ?: 'Stripe could not schedule cancellation.'], 502);
        }

        $endsAt = $response->json('current_period_end');
        $user->update([
            'subscription_cancel_at_period_end' => (bool) $response->json('cancel_at_period_end', true),
            'subscription_ends_at' => is_numeric($endsAt) ? now()->setTimestamp((int) $endsAt) : $user->subscription_ends_at,
        ]);

        return response()->json(['message' => 'Premium will remain available through the current billing period.', 'subscription' => $this->subscriptionData($user->fresh())]);
    }

    public function portal(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user->stripe_customer_id) {
            return response()->json(['message' => 'Stripe has no customer record for this account yet.'], 409);
        }
        $secret = $this->testSecret();
        if ($secret === null) {
            return response()->json(['message' => 'Stripe Test Mode is not configured on the server.'], 503);
        }

        try {
            $response = Http::asForm()->acceptJson()->withToken($secret)->timeout(15)
                ->post('https://api.stripe.com/v1/billing_portal/sessions', [
                    'customer' => $user->stripe_customer_id,
                    'return_url' => rtrim((string) config('app.frontend_url'), '/').'/#pricing',
                ]);
        } catch (\Throwable $exception) {
            report($exception);

            return response()->json(['message' => 'Stripe billing settings could not be opened. Please try again shortly.'], 502);
        }

        if (! $response->successful() || ! is_string($response->json('url'))) {
            return response()->json(['message' => $response->json('error.message') ?: 'Stripe billing settings could not be opened.'], 502);
        }

        return response()->json(['portal_url' => $response->json('url')]);
    }

    public function status(Request $request): JsonResponse
    {
        $user = $request->user();
        if (in_array($user->subscription_status, ['active', 'trialing'], true)
            && $user->subscription_ends_at !== null
            && $user->subscription_ends_at->isPast()) {
            $user->update(['plan' => 'free', 'subscription_status' => 'expired', 'subscription_cancel_at_period_end' => false]);
            $user->refresh();
        }

        return response()->json(['subscription' => $this->subscriptionData($user)]);
    }

    private function testSecret(): ?string
    {
        $secret = (string) config('services.stripe.secret');
        $publicKey = (string) config('services.stripe.key');
        if (! str_starts_with($secret, 'sk_test_') || ($publicKey !== '' && ! str_starts_with($publicKey, 'pk_test_'))) {
            return null;
        }

        return $secret;
    }

    private function subscriptionData($user): array
    {
        return [
            'plan' => $user->hasPremiumAccess() ? 'premium' : 'free',
            'status' => $user->subscription_status,
            'ends_at' => $user->subscription_ends_at,
            'cancel_at_period_end' => (bool) $user->subscription_cancel_at_period_end,
        ];
    }

    private function stripeId(mixed $value): ?string
    {
        if (is_string($value) && $value !== '') return $value;
        if (is_array($value) && is_string($value['id'] ?? null)) return $value['id'];
        return null;
    }
}
