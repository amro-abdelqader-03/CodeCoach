<?php

namespace Database\Seeders;

use App\Models\Appointment;
use App\Models\Challenge;
use App\Models\EvaluationSlot;
use App\Models\User;
use Illuminate\Database\Seeder;

class PeerReviewSeeder extends Seeder
{
    public function run(): void
    {
        $users = User::query()->whereIn('email', UserSeeder::learnerEmails())->orderBy('email')->get()->values();
        $challenge = Challenge::where('title', 'Responsive Studio Landing Page')->firstOrFail();

        // Six learners receive three distinct completed human reviews apiece.
        for ($learnerIndex = 0; $learnerIndex < 6; $learnerIndex++) {
            $learner = $users[$learnerIndex];
            for ($reviewIndex = 0; $reviewIndex < 3; $reviewIndex++) {
                $evaluator = $users[12 + ($learnerIndex * 3) + $reviewIndex];
                $start = now()->subDays(3 + ($learnerIndex * 3) + $reviewIndex)->setTime(10 + $reviewIndex, 0);
                $slot = $this->slot($evaluator, $start, 'completed');
                $this->appointment($slot, $learner, $challenge, $start, 'completed', 100, 'The submission covers the task requirements with clear structure and responsive behavior.', 'released');
            }
        }

        // Near-term availability and booked review sessions use the supported five-day window.
        for ($index = 0; $index < 10; $index++) {
            $evaluator = $users[40 + $index];
            $start = now()->addDays(1 + ($index % 5))->setTime(10 + intdiv($index, 5), 0)->startOfMinute();
            $slot = $this->slot($evaluator, $start, $index < 5 ? 'open' : 'booked', $index < 5 ? 60 : 15);

            if ($index >= 5) {
                $learner = $users[70 + ($index - 5)];
                $this->appointment($slot, $learner, $challenge, $start, 'booked', null, null, 'held');
            }
        }

        // When a rolling seeded appointment has passed since the previous run,
        // settle it as a completed review and close its own slot.
        $rollingEvaluatorIds = $users->slice(40, 10)->pluck('id');
        $rollingLearnerIds = $users->slice(70, 5)->pluck('id');
        $expiredAppointments = Appointment::query()
            ->whereIn('evaluator_id', $rollingEvaluatorIds)
            ->whereIn('user_id', $rollingLearnerIds)
            ->where('challenge_id', $challenge->id)
            ->where('status', 'booked')
            ->where('end_date', '<', now())
            ->get();
        foreach ($expiredAppointments as $expiredAppointment) {
            $expiredAppointment->update([
                'status' => 'completed',
                'human_score' => 100,
                'human_criteria' => array_fill(0, count(Appointment::humanEvaluationCriteria()), true),
                'feedback' => 'The submission covers the task requirements with clear structure and responsive behavior.',
                'completed_at' => $expiredAppointment->end_date,
                'evaluation_point_status' => 'released',
            ]);
            $expiredAppointment->slot()->update(['status' => 'completed']);
        }

        // The first six learners have three passing reviews for this challenge.
        // Reflect the lifecycle state that the live review flow sets after approval.
        foreach ($users->take(6) as $learner) {
            $learner->submissions()
                ->where('challenge_id', $challenge->id)
                ->whereNotNull('task_completed_at')
                ->update(['status' => 'completed']);
        }

        $completedByUser = Appointment::query()
            ->whereIn('user_id', $users->pluck('id'))
            ->where('status', 'completed')->selectRaw('user_id, count(*) as total')->groupBy('user_id')->pluck('total', 'user_id');
        $bookedByUser = Appointment::query()
            ->whereIn('user_id', $users->pluck('id'))
            ->where('status', 'booked')->selectRaw('user_id, count(*) as total')->groupBy('user_id')->pluck('total', 'user_id');
        $earnedByEvaluator = Appointment::query()
            ->whereIn('evaluator_id', $users->pluck('id'))
            ->whereIn('status', ['booked', 'completed'])->selectRaw('evaluator_id, count(*) as total')->groupBy('evaluator_id')->pluck('total', 'evaluator_id');
        $reservedByEvaluator = Appointment::query()
            ->whereIn('evaluator_id', $users->pluck('id'))
            ->where('status', 'booked')->selectRaw('evaluator_id, count(*) as total')->groupBy('evaluator_id')->pluck('total', 'evaluator_id');

        foreach ($users as $user) {
            $user->update([
                'evaluation_points' => max(0, 5 - (int) ($completedByUser[$user->id] ?? 0) - (int) ($bookedByUser[$user->id] ?? 0) + (int) ($earnedByEvaluator[$user->id] ?? 0)),
                'reserved_evaluation_points' => (int) ($reservedByEvaluator[$user->id] ?? 0),
            ]);
        }
    }

    private function slot(User $evaluator, $start, string $status, int $durationMinutes = 60): EvaluationSlot
    {
        return EvaluationSlot::updateOrCreate(
            ['evaluator_id' => $evaluator->id, 'start_date' => $start],
            ['end_date' => $start->copy()->addMinutes($durationMinutes), 'status' => $status, 'google_meet_link' => null],
        );
    }

    private function appointment(EvaluationSlot $slot, User $learner, Challenge $challenge, $start, string $status, ?int $score, ?string $feedback, string $pointStatus): void
    {
        $criteria = $score === null ? null : array_fill(0, count(Appointment::humanEvaluationCriteria()), true);
        Appointment::updateOrCreate(
            ['evaluation_slot_id' => $slot->id, 'user_id' => $learner->id],
            [
                'start_date' => $start,
                'end_date' => $start->copy()->addMinutes(15),
                'evaluator_id' => $slot->evaluator_id,
                'challenge_id' => $challenge->id,
                'submission_id' => null,
                'status' => $status,
                'human_score' => $score,
                'feedback' => $feedback,
                'human_criteria' => $criteria,
                'completed_at' => $status === 'completed' ? $start->copy()->addMinutes(15) : null,
                'evaluation_point_status' => $pointStatus,
                'google_meet_link' => null,
                'cancelled_by_id' => null,
                'cancelled_at' => null,
            ],
        );
    }
}
