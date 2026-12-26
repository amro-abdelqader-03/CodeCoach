<?php

namespace App\Http\Controllers;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StripeWebhookController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $secret = (string) config('services.stripe.webhook_secret');
        if ($secret === '') {
            return response()->json(['message' => 'Stripe webhook signing secret is not configured.'], 503);
        }

        $payload = $request->getContent();
        if (! $this->hasValidSignature($payload, (string) $request->header('Stripe-Signature'), $secret)) {
            return response()->json(['message' => 'Invalid Stripe webhook signature.'], 400);
        }

        $event = json_decode($payload, true);
        if (! is_array($event) || ! is_string($event['id'] ?? null) || ! is_string($event['type'] ?? null)) {
            return response()->json(['message' => 'Malformed Stripe event.'], 400);
        }
        if (($event['livemode'] ?? null) !== false) {
            return response()->json(['message' => 'Only Stripe Test Mode events are accepted.'], 400);
        }

        $processed = DB::transaction(function () use ($event): bool {
            $inserted = DB::table('stripe_webhook_events')->insertOrIgnore([
                'id' => $event['id'],
                'type' => $event['type'],
                'processed_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            if ($inserted === 0) {
                return false;
            }

            $object = $event['data']['object'] ?? [];
            if (! is_array($object)) {
                return true;
            }

            $eventCreated = is_numeric($event['created'] ?? null) ? (int) $event['created'] : now()->timestamp;
            match ($event['type']) {
                'checkout.session.completed' => $this->checkoutCompleted($object, $eventCreated),
                'checkout.session.expired' => $this->checkoutExpired($object),
                'customer.subscription.updated' => $this->syncSubscription($object, $eventCreated),
                'customer.subscription.deleted' => $this->syncSubscription($object, $eventCreated, deleted: true),
                'invoice.paid' => $this->invoicePaid($object, $eventCreated),
                'invoice.payment_failed' => $this->invoiceFailed($object, $eventCreated),
                default => null,
            };

            return true;
        });

        return response()->json(['received' => true, 'duplicate' => ! $processed]);
    }

    private function checkoutCompleted(array $session, int $eventCreated): void
    {
        if (($session['mode'] ?? null) !== 'subscription' || ($session['payment_status'] ?? null) !== 'paid') {
            return;
        }
        $userId = filter_var($session['metadata']['user_id'] ?? null, FILTER_VALIDATE_INT);
        $subscriptionId = $this->stripeId($session['subscription'] ?? null);
        if (! $userId || ! $subscriptionId) {
            return;
        }

        $user = User::find($userId);
        if (! $user || ($user->stripe_checkout_session_id !== ($session['id'] ?? null))
            || ($user->stripe_subscription_event_created_at !== null && $eventCreated < (int) $user->stripe_subscription_event_created_at)) {
            return;
        }

        $user->update([
            'plan' => 'premium',
            'subscription_status' => 'active',
            'stripe_customer_id' => $this->stripeId($session['customer'] ?? null),
            'stripe_subscription_id' => $subscriptionId,
            'stripe_checkout_session_id' => $session['id'] ?? null,
            'subscription_ends_at' => null,
            'subscription_cancel_at_period_end' => false,
            'stripe_subscription_event_created_at' => $eventCreated,
        ]);
    }

    private function checkoutExpired(array $session): void
    {
        $userId = filter_var($session['metadata']['user_id'] ?? null, FILTER_VALIDATE_INT);
        if (! $userId) {
            return;
        }

        User::whereKey($userId)->where('stripe_checkout_session_id', $session['id'] ?? '')->update(['stripe_checkout_session_id' => null]);
    }

    private function syncSubscription(array $subscription, int $eventCreated, bool $deleted = false): void
    {
        $subscriptionId = $this->stripeId($subscription['id'] ?? null);
        $customerId = $this->stripeId($subscription['customer'] ?? null);
        $metadataUserId = filter_var($subscription['metadata']['user_id'] ?? null, FILTER_VALIDATE_INT);
        if (! $metadataUserId && ! $subscriptionId && ! $customerId) {
            return;
        }
        $user = $metadataUserId
            ? User::find($metadataUserId)
            : User::query()->where(function ($query) use ($subscriptionId, $customerId): void {
                if ($subscriptionId) $query->where('stripe_subscription_id', $subscriptionId);
                if ($customerId) $query->orWhere('stripe_customer_id', $customerId);
            })->first();
        if (! $user) {
            return;
        }
        if (($subscriptionId && $user->stripe_subscription_id && $user->stripe_subscription_id !== $subscriptionId)
            || ($user->stripe_subscription_event_created_at !== null && $eventCreated < (int) $user->stripe_subscription_event_created_at)) {
            return;
        }

        $status = $deleted ? 'canceled' : (string) ($subscription['status'] ?? 'incomplete');
        $endsAt = $subscription['current_period_end'] ?? $subscription['cancel_at'] ?? null;
        $premium = in_array($status, ['active', 'trialing'], true)
            && (! is_numeric($endsAt) || (int) $endsAt > now()->timestamp);

        $user->update([
            'plan' => $premium ? 'premium' : 'free',
            'subscription_status' => $status,
            'stripe_customer_id' => $customerId ?: $user->stripe_customer_id,
            'stripe_subscription_id' => $subscriptionId ?: $user->stripe_subscription_id,
            'subscription_ends_at' => is_numeric($endsAt) ? Carbon::createFromTimestamp((int) $endsAt) : $user->subscription_ends_at,
            'subscription_cancel_at_period_end' => ! $deleted && (bool) ($subscription['cancel_at_period_end'] ?? false),
            'stripe_subscription_event_created_at' => $eventCreated,
        ]);
    }

    private function invoicePaid(array $invoice, int $eventCreated): void
    {
        $this->updateInvoiceSubscription($invoice, 'active', 'premium', $eventCreated);
    }

    private function invoiceFailed(array $invoice, int $eventCreated): void
    {
        $this->updateInvoiceSubscription($invoice, 'past_due', 'free', $eventCreated);
    }

    private function updateInvoiceSubscription(array $invoice, string $status, string $plan, int $eventCreated): void
    {
        $subscriptionId = $this->stripeId($invoice['subscription'] ?? $invoice['parent']['subscription_details']['subscription'] ?? null);
        if (! $subscriptionId) {
            return;
        }

        $user = User::where('stripe_subscription_id', $subscriptionId)->first();
        if ($user && ($user->stripe_subscription_event_created_at === null || $eventCreated >= (int) $user->stripe_subscription_event_created_at)) {
            $endsAt = null;
            foreach (($invoice['lines']['data'] ?? []) as $line) {
                $periodEnd = $line['period']['end'] ?? null;
                if (is_numeric($periodEnd) && ($endsAt === null || (int) $periodEnd > $endsAt)) {
                    $endsAt = (int) $periodEnd;
                }
            }
            $user->update([
                'subscription_status' => $status,
                'plan' => $plan,
                ...($status === 'active' && $endsAt !== null ? ['subscription_ends_at' => Carbon::createFromTimestamp($endsAt)] : []),
                'stripe_subscription_event_created_at' => $eventCreated,
            ]);
        }
    }

    private function stripeId(mixed $value): ?string
    {
        if (is_string($value) && $value !== '') {
            return $value;
        }
        if (is_array($value) && is_string($value['id'] ?? null)) {
            return $value['id'];
        }

        return null;
    }

    private function hasValidSignature(string $payload, string $header, string $secret): bool
    {
        $timestamp = null;
        $signatures = [];
        foreach (explode(',', $header) as $part) {
            [$key, $value] = array_pad(explode('=', trim($part), 2), 2, null);
            if ($key === 't' && is_string($value)) {
                $timestamp = $value;
            } elseif ($key === 'v1' && is_string($value)) {
                $signatures[] = $value;
            }
        }
        if (! $timestamp || ! ctype_digit($timestamp) || abs(now()->timestamp - (int) $timestamp) > 300 || $signatures === []) {
            return false;
        }

        $expected = hash_hmac('sha256', $timestamp.'.'.$payload, $secret);
        foreach ($signatures as $signature) {
            if (hash_equals($expected, $signature)) {
                return true;
            }
        }

        return false;
    }
}
