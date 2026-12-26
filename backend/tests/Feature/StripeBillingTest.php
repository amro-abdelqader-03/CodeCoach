<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Challenge;
use App\Models\ChallengeSubmission;
use App\Models\ChallengeTask;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class StripeBillingTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_is_server_created_and_does_not_activate_a_plan_before_webhook(): void
    {
        config(['services.stripe.key' => 'pk_test_example', 'services.stripe.secret' => 'sk_test_example']);
        Http::fake(['https://api.stripe.com/v1/checkout/sessions' => Http::response(['id' => 'cs_test_1', 'url' => 'https://checkout.stripe.com/c/pay/test'], 200)]);
        $user = User::factory()->create(['role' => 'user']);

        $this->postJson('/api/user/billing/checkout')->assertUnauthorized();
        $this->actingAs($user, 'user')->postJson('/api/user/billing/checkout')
            ->assertOk()->assertJsonPath('checkout_url', 'https://checkout.stripe.com/c/pay/test');

        $this->assertDatabaseHas('users', ['id' => $user->id, 'plan' => 'free', 'subscription_status' => 'free', 'stripe_checkout_session_id' => 'cs_test_1']);
        Http::assertSent(fn ($request) => $request->url() === 'https://api.stripe.com/v1/checkout/sessions'
            && $request['mode'] === 'subscription'
            && $request['allowed_payment_method_types'][0] === 'card'
            && (int) $request['line_items'][0]['price_data']['unit_amount'] === 2000
            && $request['line_items'][0]['price_data']['recurring']['interval'] === 'month');
    }

    public function test_verified_checkout_webhook_activates_premium_and_duplicate_events_are_ignored(): void
    {
        config(['services.stripe.webhook_secret' => 'whsec_test_example']);
        $user = User::factory()->create(['role' => 'user', 'stripe_checkout_session_id' => 'cs_test_paid_1']);
        $event = [
            'id' => 'evt_checkout_paid_1', 'type' => 'checkout.session.completed', 'livemode' => false,
            'data' => ['object' => [
                'id' => 'cs_test_paid_1', 'mode' => 'subscription', 'payment_status' => 'paid',
                'customer' => 'cus_test_1', 'subscription' => 'sub_test_1',
                'metadata' => ['user_id' => (string) $user->id, 'plan' => 'premium'],
            ]],
        ];

        $this->postStripeEvent($event)->assertOk()->assertJsonPath('duplicate', false);
        $this->postStripeEvent($event)->assertOk()->assertJsonPath('duplicate', true);
        $this->assertDatabaseHas('users', [
            'id' => $user->id, 'plan' => 'premium', 'subscription_status' => 'active',
            'stripe_customer_id' => 'cus_test_1', 'stripe_subscription_id' => 'sub_test_1',
        ]);
        $this->assertDatabaseCount('stripe_webhook_events', 1);

        Http::fake([
            'https://api.stripe.com/v1/checkout/sessions/cs_test_paid_1*' => Http::response([
                'id' => 'cs_test_paid_1', 'mode' => 'subscription', 'payment_status' => 'paid',
                'metadata' => ['user_id' => (string) $user->id], 'customer' => 'cus_test_1',
                'subscription' => ['id' => 'sub_test_1', 'status' => 'active'],
            ], 200),
            'http://127.0.0.1:11434/api/chat' => Http::response(['message' => ['content' => 'Welcome to Premium coaching.']], 200),
        ]);
        $this->actingAs($user->fresh(), 'user')->postJson('/api/user/billing/verify-checkout', ['session_id' => 'cs_test_paid_1'])
            ->assertOk()->assertJsonPath('subscription.plan', 'premium');
        auth()->forgetGuards();
        $this->actingAs($user->fresh(), 'user')->getJson('/api/user/me')->assertOk()
            ->assertJsonPath('user.has_premium_access', true);
        auth()->forgetGuards();
        $this->actingAs($user->fresh(), 'user')->postJson('/api/user/coach/chat', ['message' => 'Help me with flexbox'])
            ->assertOk()->assertJsonPath('reply', 'Welcome to Premium coaching.');
    }

    public function test_failed_invoice_removes_premium_entitlement_and_active_subscriptions_cannot_checkout_again(): void
    {
        config(['services.stripe.webhook_secret' => 'whsec_test_example', 'services.stripe.key' => 'pk_test_example', 'services.stripe.secret' => 'sk_test_example']);
        $user = User::factory()->create([
            'role' => 'user', 'plan' => 'premium', 'subscription_status' => 'active',
            'stripe_customer_id' => 'cus_test_2', 'stripe_subscription_id' => 'sub_test_2',
        ]);
        $this->actingAs($user, 'user')->postJson('/api/user/billing/checkout')->assertStatus(409);

        $event = ['id' => 'evt_invoice_failed_1', 'type' => 'invoice.payment_failed', 'livemode' => false, 'data' => ['object' => ['subscription' => 'sub_test_2']]];
        $this->postStripeEvent($event)->assertOk();
        $this->assertDatabaseHas('users', ['id' => $user->id, 'plan' => 'free', 'subscription_status' => 'past_due']);
    }

    public function test_cancellation_is_sent_to_stripe_and_keeps_access_until_period_end(): void
    {
        config(['services.stripe.key' => 'pk_test_example', 'services.stripe.secret' => 'sk_test_example']);
        $periodEnd = now()->addMonth()->timestamp;
        Http::fake(['https://api.stripe.com/v1/subscriptions/sub_test_cancel' => Http::response([
            'id' => 'sub_test_cancel', 'status' => 'active', 'cancel_at_period_end' => true, 'current_period_end' => $periodEnd,
        ], 200)]);
        $user = User::factory()->create([
            'role' => 'user', 'plan' => 'premium', 'subscription_status' => 'active',
            'stripe_subscription_id' => 'sub_test_cancel',
        ]);

        $this->actingAs($user, 'user')->postJson('/api/user/billing/cancel')->assertOk();
        $this->assertDatabaseHas('users', ['id' => $user->id, 'plan' => 'premium', 'subscription_cancel_at_period_end' => true]);
        $this->assertTrue($user->fresh()->hasPremiumAccess());
    }

    public function test_webhook_rejects_an_invalid_signature(): void
    {
        config(['services.stripe.webhook_secret' => 'whsec_test_example']);
        $this->call('POST', '/api/webhooks/stripe', [], [], [], ['HTTP_STRIPE_SIGNATURE' => 't=1,v1=invalid'], '{"id":"evt_invalid","type":"invoice.paid","data":{"object":{}}}')
            ->assertBadRequest();
    }

    public function test_free_daily_challenge_and_ai_evaluation_limits_are_enforced(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $existingChallenge = $user->challenges()->create([
            'title' => 'Already created today', 'description' => 'A current learning brief.',
            'difficulty' => 'easy', 'status' => 'draft',
        ]);
        $this->actingAs($user, 'user')->postJson('/api/user/challenges', [])->assertUnprocessable()
            ->assertJsonValidationErrors('plan');

        $publicChallenge = Challenge::create([
            'title' => 'Public practice', 'description' => 'A short practice task.',
            'difficulty' => 'easy', 'status' => 'published',
        ]);
        $task = ChallengeTask::create(['challenge_id' => $publicChallenge->id, 'description' => 'Write a clear structure.', 'skills' => ['HTML'], 'status' => 'incomplete']);
        ChallengeSubmission::create([
            'challenge_id' => $publicChallenge->id, 'challenge_task_id' => $task->id, 'user_id' => $user->id,
            'html_code' => '', 'submission_file_content' => 'already evaluated today',
            'task_completed_at' => now(), 'status' => 'evaluated', 'ai_score' => 70,
            'ai_evaluated_at' => now(), 'created_at' => now(),
        ]);
        $this->postJson("/api/user/challenges/{$publicChallenge->id}/tasks/{$task->id}/submissions", [])
            ->assertUnprocessable()->assertJsonValidationErrors('plan');
    }

    public function test_expired_subscription_is_demoted_when_status_is_checked(): void
    {
        $user = User::factory()->create([
            'role' => 'user', 'plan' => 'premium', 'subscription_status' => 'active',
            'subscription_ends_at' => now()->subMinute(),
        ]);

        $this->actingAs($user, 'user')->getJson('/api/user/billing/status')
            ->assertOk()->assertJsonPath('subscription.plan', 'free')->assertJsonPath('subscription.status', 'expired');
        $this->assertDatabaseHas('users', ['id' => $user->id, 'plan' => 'free', 'subscription_status' => 'expired']);
    }

    public function test_free_users_are_blocked_from_ai_coach_before_the_ai_service_is_called(): void
    {
        Http::fake();
        $user = User::factory()->create(['role' => 'user']);

        $this->actingAs($user, 'user')->postJson('/api/user/coach/chat', ['message' => 'Please help'])
            ->assertForbidden()
            ->assertJsonPath('code', 'premium_required');

        Http::assertNothingSent();
    }

    public function test_verified_checkout_session_activates_premium_immediately_and_unlocks_ai_coach(): void
    {
        config(['services.stripe.key' => 'pk_test_example', 'services.stripe.secret' => 'sk_test_example']);
        $user = User::factory()->create(['role' => 'user', 'stripe_checkout_session_id' => 'cs_test_immediate_1']);
        Http::fake([
            'https://api.stripe.com/v1/checkout/sessions/cs_test_immediate_1*' => Http::response([
                'id' => 'cs_test_immediate_1', 'mode' => 'subscription', 'payment_status' => 'paid',
                'metadata' => ['user_id' => (string) $user->id], 'customer' => 'cus_immediate_1',
                'subscription' => ['id' => 'sub_immediate_1', 'status' => 'active', 'current_period_end' => now()->addMonth()->timestamp],
            ], 200),
            'http://127.0.0.1:11434/api/chat' => Http::response(['message' => ['content' => 'Premium coach reply']], 200),
        ]);

        $result = $this->actingAs($user, 'user')->postJson('/api/user/billing/verify-checkout', ['session_id' => 'cs_test_immediate_1'])
            ->assertOk()->assertJsonPath('subscription.plan', 'premium')->assertJsonPath('user.has_premium_access', true);
        $this->assertDatabaseHas('users', [
            'id' => $user->id, 'plan' => 'premium', 'subscription_status' => 'active',
            'stripe_customer_id' => 'cus_immediate_1', 'stripe_subscription_id' => 'sub_immediate_1',
        ]);
        $result->assertOk();
        auth()->forgetGuards();
        $this->actingAs($user->fresh(), 'user');
        $this->postJson('/api/user/coach/chat', ['message' => 'Help me learn CSS'])->assertOk()->assertJsonPath('reply', 'Premium coach reply');
    }

    public function test_checkout_verification_rejects_unpaid_sessions_and_other_users_sessions(): void
    {
        config(['services.stripe.key' => 'pk_test_example', 'services.stripe.secret' => 'sk_test_example']);
        $owner = User::factory()->create(['role' => 'user', 'stripe_checkout_session_id' => 'cs_test_owned_1']);
        $other = User::factory()->create(['role' => 'user']);
        Http::fake(['https://api.stripe.com/v1/checkout/sessions/cs_test_owned_1*' => Http::response([
            'id' => 'cs_test_owned_1', 'mode' => 'subscription', 'payment_status' => 'unpaid',
            'metadata' => ['user_id' => (string) $owner->id],
            'subscription' => ['id' => 'sub_unpaid_1', 'status' => 'incomplete'],
        ], 200)]);

        $this->actingAs($other, 'user')->postJson('/api/user/billing/verify-checkout', ['session_id' => 'cs_test_owned_1'])->assertForbidden();
        auth()->forgetGuards();
        $this->actingAs($owner, 'user')->postJson('/api/user/billing/verify-checkout', ['session_id' => 'cs_test_owned_1'])->assertUnprocessable();
        $this->assertDatabaseHas('users', ['id' => $owner->id, 'plan' => 'free', 'subscription_status' => 'free']);
    }

    public function test_checkout_reuses_an_open_session_and_rejects_a_second_active_subscription(): void
    {
        config(['services.stripe.key' => 'pk_test_example', 'services.stripe.secret' => 'sk_test_example']);
        $user = User::factory()->create(['role' => 'user', 'stripe_checkout_session_id' => 'cs_test_pending_1']);
        Http::fake(['https://api.stripe.com/v1/checkout/sessions/cs_test_pending_1' => Http::response([
            'id' => 'cs_test_pending_1', 'status' => 'open', 'url' => 'https://checkout.stripe.com/c/pay/pending',
        ], 200)]);

        $this->actingAs($user, 'user')->postJson('/api/user/billing/checkout')
            ->assertOk()->assertJsonPath('reused', true)->assertJsonPath('checkout_url', 'https://checkout.stripe.com/c/pay/pending');
        Http::assertSentCount(1);

        $user->update(['plan' => 'premium', 'subscription_status' => 'active', 'stripe_subscription_id' => 'sub_active_1']);
        $this->postJson('/api/user/billing/checkout')->assertConflict();
        Http::assertSentCount(1);
    }

    public function test_older_subscription_webhook_cannot_overwrite_a_newer_state(): void
    {
        config(['services.stripe.webhook_secret' => 'whsec_test_example']);
        $user = User::factory()->create([
            'role' => 'user', 'plan' => 'premium', 'subscription_status' => 'active',
            'stripe_subscription_id' => 'sub_ordered_1', 'stripe_subscription_event_created_at' => now()->timestamp,
        ]);
        $event = [
            'id' => 'evt_old_failure_1', 'type' => 'invoice.payment_failed', 'livemode' => false,
            'created' => now()->subMinute()->timestamp,
            'data' => ['object' => ['subscription' => 'sub_ordered_1']],
        ];

        $this->postStripeEvent($event)->assertOk();
        $this->assertDatabaseHas('users', [
            'id' => $user->id, 'plan' => 'premium', 'subscription_status' => 'active',
        ]);
    }

    public function test_past_due_and_expired_premium_records_do_not_grant_ai_coach_access(): void
    {
        $pastDue = User::factory()->create(['role' => 'user', 'plan' => 'premium', 'subscription_status' => 'past_due']);
        $this->actingAs($pastDue, 'user')->postJson('/api/user/coach/chat', ['message' => 'Please help'])->assertForbidden();

        auth()->forgetGuards();
        $expired = User::factory()->create([
            'role' => 'user', 'plan' => 'premium', 'subscription_status' => 'active',
            'subscription_ends_at' => now()->subMinute(),
        ]);
        $this->actingAs($expired, 'user')->postJson('/api/user/coach/chat', ['message' => 'Please help'])->assertForbidden();
    }

    private function postStripeEvent(array $event)
    {
        $payload = json_encode($event, JSON_THROW_ON_ERROR);
        $timestamp = now()->timestamp;
        $signature = hash_hmac('sha256', $timestamp.'.'.$payload, 'whsec_test_example');

        return $this->call('POST', '/api/webhooks/stripe', [], [], [], [
            'HTTP_STRIPE_SIGNATURE' => "t={$timestamp},v1={$signature}",
            'CONTENT_TYPE' => 'application/json',
        ], $payload);
    }
}
