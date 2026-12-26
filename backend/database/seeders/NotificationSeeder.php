<?php

namespace Database\Seeders;

use App\Models\Appointment;
use App\Models\ChallengeSubmission;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class NotificationSeeder extends Seeder
{
    public function run(): void
    {
        $users = User::query()->whereIn('email', UserSeeder::learnerEmails())->orderBy('email')->get()->values();
        $submissions = ChallengeSubmission::query()->with('challenge')->whereIn('user_id', $users->pluck('id'))->whereNotNull('ai_evaluated_at')->orderBy('id')->limit(80)->get();
        foreach ($submissions as $index => $submission) {
            $this->store(
                $submission->user_id,
                "submission-evaluated-{$submission->id}",
                'Challenge evaluation completed',
                "Your work on {$submission->challenge->title} received an AI evaluation.",
                'challenge_evaluated', $submission->id, 'submission',
                $submission->ai_evaluated_at,
                $index % 3 === 0,
            );
            if ($submission->ai_xp_awarded_at) {
                $this->store($submission->user_id, "xp-earned-{$submission->id}", 'XP earned', 'You earned 10 XP for a passing AI evaluation.', 'xp_reward', $submission->id, 'submission', $submission->ai_xp_awarded_at, $index % 2 === 0);
            }
        }

        $appointments = Appointment::query()->with('challenge')->whereIn('user_id', $users->pluck('id'))->orderBy('id')->get();
        foreach ($appointments as $index => $appointment) {
            $date = $appointment->completed_at ?? $appointment->start_date;
            $type = $appointment->status === 'completed' ? 'challenge_evaluated' : 'evaluation_scheduled';
            $title = $appointment->status === 'completed' ? 'Peer review completed' : 'Peer review scheduled';
            $message = $appointment->status === 'completed'
                ? "Your peer review for {$appointment->challenge->title} is complete."
                : "A peer review for {$appointment->challenge->title} is scheduled for ".$appointment->start_date->format('M j, g:i A').'.';
            $this->store($appointment->user_id, "appointment-{$appointment->id}", $title, $message, $type, $appointment->id, 'appointment', $date, $index % 2 === 0);
        }
    }

    private function store(int $userId, string $eventKey, string $title, string $message, string $type, int $relatedId, string $relatedType, $createdAt, bool $read): void
    {
        $hex = md5($eventKey);
        $uuid = substr($hex, 0, 8).'-'.substr($hex, 8, 4).'-4'.substr($hex, 13, 3).'-a'.substr($hex, 17, 3).'-'.substr($hex, 20, 12);
        DB::table('notifications')->updateOrInsert(
            ['id' => $uuid],
            [
                'type' => 'App\\Notifications\\SmartCoachNotification',
                'notifiable_type' => User::class,
                'notifiable_id' => $userId,
                'data' => json_encode(['title' => $title, 'message' => $message, 'notification_type' => $type, 'related_id' => $relatedId, 'related_type' => $relatedType], JSON_THROW_ON_ERROR),
                'read_at' => $read ? $createdAt : null,
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ],
        );
    }
}
