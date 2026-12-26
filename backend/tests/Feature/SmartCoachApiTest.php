<?php

namespace Tests\Feature;

use App\Models\ShopItem;
use App\Models\Appointment;
use App\Models\Challenge;
use App\Models\ChallengeSubmission;
use App\Models\ChallengeTask;
use App\Models\EvaluationSlot;
use App\Models\User;
use App\Notifications\SmartCoachNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SmartCoachApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_session_and_admin_bearer_authentication_are_separate(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $admin = User::factory()->create(['role' => 'admin']);
        $token = $admin->createToken('test-admin', ['admin'])->plainTextToken;

        $this->actingAs($user, 'user')->getJson('/api/admin/dashboard')->assertUnauthorized();
        auth()->forgetGuards();
        $this->withToken($token)->getJson('/api/user/profile')->assertUnauthorized();
    }

    public function test_user_can_login_navigate_to_protected_api_and_logout(): void
    {
        $user = User::factory()->create(['role' => 'user', 'password' => 'password']);

        $this->withHeader('Origin', 'http://localhost:5173')
            ->postJson('/api/user/login', ['email' => $user->email, 'password' => 'password'])->assertOk();
        $this->getJson('/api/user/me')->assertOk()->assertJsonPath('user.id', $user->id);
        $this->postJson('/api/user/logout')->assertOk();
        $this->getJson('/api/user/me')->assertUnauthorized();
    }

    public function test_admin_login_issues_a_separate_token_and_logout_revokes_it(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'password' => 'password']);

        $login = $this->postJson('/api/admin/login', [
            'email' => $admin->email, 'password' => 'password', 'device_name' => 'feature-test',
        ])->assertOk();
        $token = $login->json('token');
        $this->withToken($token)->getJson('/api/admin/me')->assertOk();
        $this->withToken($token)->postJson('/api/admin/logout')->assertNoContent();
        auth()->forgetGuards();
        $this->withToken($token)->getJson('/api/admin/me')->assertUnauthorized();
    }

    public function test_shop_purchase_debits_the_database_currency_and_records_inventory(): void
    {
        $user = User::factory()->create(['role' => 'user', 'coins' => 80, 'xp' => 500]);
        $item = ShopItem::create([
            'name' => 'Night theme', 'type' => 'theme', 'image' => 'shop/night.png',
            'currency' => 'coins', 'price' => 75, 'is_active' => true,
        ]);

        $this->actingAs($user, 'user')->postJson("/api/user/shop-items/{$item->id}/purchase", ['price' => 1, 'currency' => 'xp'])
            ->assertCreated()->assertJsonPath('coins', 5)->assertJsonPath('xp', 500);
        $this->assertDatabaseHas('user_shop_items', ['user_id' => $user->id, 'shop_item_id' => $item->id]);
        $this->assertDatabaseHas('users', ['id' => $user->id, 'coins' => 5, 'xp' => 500]);
        $this->actingAs($user, 'user')->postJson("/api/user/shop-items/{$item->id}/purchase")->assertUnprocessable();

        $xpItem = ShopItem::create([
            'name' => 'Sticker', 'type' => 'sticker', 'image' => 'shop/sticker.png',
            'currency' => 'xp', 'price' => 200, 'is_active' => true,
        ]);
        $this->postJson("/api/user/shop-items/{$xpItem->id}/purchase")->assertCreated()->assertJsonPath('coins', 5)->assertJsonPath('xp', 300);
        $this->postJson("/api/user/shop-items/{$xpItem->id}/purchase")->assertUnprocessable();

        $expensive = ShopItem::create([
            'name' => 'Too expensive', 'type' => 'theme', 'image' => 'shop/expensive.png',
            'currency' => 'xp', 'price' => 1000, 'is_active' => true,
        ]);
        $this->postJson("/api/user/shop-items/{$expensive->id}/purchase")->assertUnprocessable();
        $this->assertDatabaseHas('users', ['id' => $user->id, 'coins' => 5, 'xp' => 300]);
    }

    public function test_meeting_link_is_visible_only_to_participants_during_the_appointment(): void
    {
        $learner = User::factory()->create(['role' => 'user']);
        $evaluator = User::factory()->create(['role' => 'user']);
        $outsider = User::factory()->create(['role' => 'user']);
        $appointment = Appointment::create([
            'start_date' => now()->subMinute(), 'end_date' => now()->addMinutes(10),
            'user_id' => $learner->id, 'evaluator_id' => $evaluator->id,
            'status' => 'booked', 'google_meet_link' => 'https://meet.google.com/abc-defg-hij',
        ]);

        $this->actingAs($learner, 'user')->getJson('/api/user/peer-evaluations')->assertOk()
            ->assertJsonPath('myAppointments.0.google_meet_link', $appointment->google_meet_link);
        auth()->forgetGuards();
        $this->actingAs($evaluator, 'user')->getJson('/api/user/peer-evaluations')->assertOk()
            ->assertJsonPath('appointmentsToEvaluate.0.google_meet_link', $appointment->google_meet_link);
        auth()->forgetGuards();
        $this->actingAs($outsider, 'user')->getJson('/api/user/peer-evaluations')->assertOk()
            ->assertJsonCount(0, 'myAppointments')->assertJsonCount(0, 'appointmentsToEvaluate');
    }

    public function test_user_provided_meeting_link_is_preserved_from_slot_creation_through_booking(): void
    {
        $evaluator = User::factory()->create(['role' => 'user']);
        $learner = User::factory()->create(['role' => 'user']);
        $challenge = Challenge::create([
            'title' => 'Peer review test', 'description' => 'Test challenge', 'difficulty' => 'easy',
            'user_id' => $learner->id, 'status' => 'published',
        ]);
        $task = ChallengeTask::create([
            'challenge_id' => $challenge->id, 'description' => 'Complete the review task',
            'skills' => [], 'status' => 'complete',
        ]);
        ChallengeSubmission::create([
            'challenge_id' => $challenge->id, 'challenge_task_id' => $task->id,
            'user_id' => $learner->id, 'html_code' => '<main>Done</main>',
            'status' => 'evaluated', 'ai_score' => 90,
            'ai_evaluated_at' => now(), 'task_completed_at' => now(),
        ]);

        $meetingLink = 'https://meet.google.com/abc-defg-hij';
        $slotStart = now()->addHour()->startOfMinute();
        $this->actingAs($evaluator, 'user')->postJson('/api/user/peer-evaluations/slots', [
            'start_date' => $slotStart->toDateTimeString(),
            'end_date' => $slotStart->copy()->addMinutes(30)->toDateTimeString(),
            'google_meet_link' => $meetingLink,
        ])->assertOk();

        $slot = EvaluationSlot::query()->where('evaluator_id', $evaluator->id)->firstOrFail();
        $this->assertSame($meetingLink, $slot->google_meet_link);
        auth()->forgetGuards();

        $this->actingAs($learner, 'user')->postJson("/api/user/peer-evaluations/slots/{$slot->id}/book", [
            'challenge_id' => $challenge->id,
            'appointment_start' => $slotStart->toDateTimeString(),
        ])->assertCreated();

        $this->assertDatabaseHas('appointments', [
            'evaluation_slot_id' => $slot->id,
            'google_meet_link' => $meetingLink,
        ]);
        $this->travelTo($slotStart->copy()->addSecond());
        $this->getJson('/api/user/peer-evaluations')->assertOk()
            ->assertJsonPath('myAppointments.0.google_meet_link', $meetingLink);
    }

    public function test_slot_creation_without_a_meeting_link_is_discoverable_by_other_learners(): void
    {
        $evaluator = User::factory()->create(['role' => 'user']);
        $learner = User::factory()->create(['role' => 'user']);
        $slotStart = now()->addHours(2)->startOfMinute();

        $this->actingAs($evaluator, 'user')->postJson('/api/user/peer-evaluations/slots', [
            'start_date' => $slotStart->toDateTimeString(),
            'end_date' => $slotStart->copy()->addMinutes(30)->toDateTimeString(),
        ])->assertOk();

        $slot = EvaluationSlot::query()->where('evaluator_id', $evaluator->id)->firstOrFail();
        $this->assertNull($slot->google_meet_link);
        auth()->forgetGuards();

        $this->actingAs($learner, 'user')->getJson('/api/user/peer-evaluations')->assertOk()
            ->assertJsonPath('openSlots.0.id', $slot->id)
            ->assertJsonPath('openSlots.0.evaluator.id', $evaluator->id);
    }

    public function test_user_can_edit_profile_and_replace_a_valid_profile_picture(): void
    {
        Storage::fake('public');
        $user = User::factory()->create(['role' => 'user', 'name' => 'Before', 'email' => 'before@example.com']);
        $other = User::factory()->create(['role' => 'user', 'name' => 'Other', 'email' => 'other@example.com']);

        $firstResponse = $this->actingAs($user, 'user')->post('/api/user/profile', [
            '_method' => 'PATCH',
            'name' => 'After One',
            'email' => 'after-one@example.com',
            'profile_pic' => UploadedFile::fake()->createWithContent('first.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/0QAAAABJRU5ErkJggg==')),
        ], ['Accept' => 'application/json'])->assertOk()->assertJsonPath('member.name', 'After One');
        $firstPath = $firstResponse->json('member.profile_pic');
        Storage::disk('public')->assertExists($firstPath);

        $secondResponse = $this->post('/api/user/profile', [
            '_method' => 'PATCH',
            'name' => 'After Two',
            'email' => 'after-two@example.com',
            'profile_pic' => UploadedFile::fake()->createWithContent('second.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/0QAAAABJRU5ErkJggg==')),
        ], ['Accept' => 'application/json'])->assertOk()->assertJsonPath('member.email', 'after-two@example.com');
        $secondPath = $secondResponse->json('member.profile_pic');
        Storage::disk('public')->assertExists($secondPath);
        Storage::disk('public')->assertMissing($firstPath);
        $this->assertDatabaseHas('users', ['id' => $user->id, 'name' => 'After Two', 'email' => 'after-two@example.com']);
        $this->assertDatabaseHas('users', ['id' => $other->id, 'name' => 'Other', 'email' => 'other@example.com']);

        $this->post('/api/user/profile', [
            '_method' => 'PATCH',
            'name' => 'After Two',
            'email' => 'after-two@example.com',
            'profile_pic' => UploadedFile::fake()->create('not-an-image.txt', 4, 'text/plain'),
        ], ['Accept' => 'application/json'])->assertUnprocessable();
        Storage::disk('public')->assertExists($secondPath);

        $this->post('/api/user/profile', [
            '_method' => 'PATCH',
            'name' => 'After Two',
            'email' => 'other@example.com',
        ], ['Accept' => 'application/json'])->assertUnprocessable();

        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/0QAAAABJRU5ErkJggg==');
        $this->post('/api/user/profile', [
            '_method' => 'PATCH',
            'name' => 'After Two',
            'email' => 'after-two@example.com',
            'profile_pic' => UploadedFile::fake()->createWithContent('too-large.png', $png.str_repeat('x', 2 * 1024 * 1024)),
        ], ['Accept' => 'application/json'])->assertUnprocessable();
        Storage::disk('public')->assertExists($secondPath);
    }

    public function test_activity_calendar_counts_recorded_events_and_streaks_in_app_timezone(): void
    {
        $learner = User::factory()->create(['role' => 'user']);
        $reviewer = User::factory()->create(['role' => 'user']);
        $challenge = Challenge::create([
            'title' => 'Activity calendar test', 'description' => 'Activity source', 'difficulty' => 'easy',
            'user_id' => $learner->id, 'status' => 'published',
        ]);
        $task = ChallengeTask::create([
            'challenge_id' => $challenge->id, 'description' => 'Completed task', 'skills' => [], 'status' => 'complete',
        ]);
        $today = now()->startOfDay();
        $yesterday = $today->copy()->subDay()->addHours(12);
        ChallengeSubmission::create([
            'challenge_id' => $challenge->id, 'challenge_task_id' => $task->id, 'user_id' => $learner->id,
            'html_code' => '<main>Done</main>', 'status' => 'evaluated', 'ai_score' => 92,
            'task_completed_at' => $yesterday, 'ai_evaluated_at' => $yesterday->copy()->addMinutes(10),
        ]);
        Appointment::create([
            'start_date' => $today->copy()->addHour(), 'end_date' => $today->copy()->addMinutes(75),
            'evaluator_id' => $learner->id, 'user_id' => $reviewer->id, 'status' => 'completed',
            'completed_at' => $today->copy()->addHour(),
        ]);

        $response = $this->actingAs($learner, 'user')->getJson('/api/user/profile')->assertOk();
        $response->assertJsonPath('activityCalendar.total', 3)
            ->assertJsonPath('activityCalendar.current_streak', 2)
            ->assertJsonPath('activityCalendar.longest_streak', 2)
            ->assertJsonPath('activityCalendar.days.'.$yesterday->toDateString().'.completed_tasks', 1)
            ->assertJsonPath('activityCalendar.days.'.$yesterday->toDateString().'.ai_evaluations', 1)
            ->assertJsonPath('activityCalendar.days.'.$today->toDateString().'.peer_reviews', 1);
    }

    public function test_notifications_are_scoped_to_the_authenticated_recipient(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $other = User::factory()->create(['role' => 'user']);
        $user->notify(new SmartCoachNotification('Welcome', 'Your account is ready.', 'welcome'));
        $other->notify(new SmartCoachNotification('Private', 'Another user notice.', 'private'));

        $response = $this->actingAs($user, 'user')->getJson('/api/user/notifications')->assertOk();
        $this->assertCount(1, $response->json('notifications.data'));
        $this->assertSame('Welcome', $response->json('notifications.data.0.data.title'));
    }
}
