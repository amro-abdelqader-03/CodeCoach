<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Challenge;
use App\Models\ChallengeSubmission;
use App\Models\EvaluationSlot;
use App\Models\User;
use App\Notifications\SmartCoachNotification;
use App\Services\PeerEvaluationNotificationService;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PeerEvaluationController extends Controller
{
    private const PASSING_SCORE = 80;

    private const PASSING_EVALUATIONS_REQUIRED = 3;

    private const PASSING_CHALLENGE_COIN_REWARD = 5;

    private const POINTS_PER_CHECK = 10;

    private const APPOINTMENT_MINUTES = 15;

    private const SLOT_MAX_DAYS_AHEAD = 5;

    private const SLOT_MAX_MINUTES = 120;

    public function index(Request $request)
    {
        $user = $request->user();
        $userId = (int) $user->id;
        $completedTaskSubmissions = ChallengeSubmission::query()
            ->where('user_id', $userId)
            ->whereNotNull('challenge_task_id')
            ->whereNotNull('task_completed_at')
            ->orderByDesc('id')
            ->get()
            ->unique('challenge_task_id')
            ->keyBy('challenge_task_id');
        $bookedChallengeIds = Appointment::query()
            ->where('user_id', $userId)
            ->whereNotNull('challenge_id')
            ->where('status', 'booked')
            ->pluck('challenge_id')
            ->all();
        $passingEvaluationCounts = Appointment::query()
            ->where('user_id', $userId)
            ->whereNotNull('challenge_id')
            ->where('status', 'completed')
            ->where('human_score', '>=', self::PASSING_SCORE)
            ->select('challenge_id', DB::raw('COUNT(*) as passing_count'))
            ->groupBy('challenge_id')
            ->get()
            ->pluck('passing_count', 'challenge_id');

        /** @var EloquentCollection<int, Challenge> $challenges */
        $challenges = Challenge::with('tasks')
            ->whereHas('tasks')
            ->latest()
            ->get();
        $eligibleChallenges = $challenges
            ->filter(function (Challenge $challenge) use ($completedTaskSubmissions, $bookedChallengeIds, $passingEvaluationCounts): bool {
                if (in_array($challenge->id, $bookedChallengeIds) || (int) $passingEvaluationCounts->get($challenge->id, 0) >= self::PASSING_EVALUATIONS_REQUIRED) {
                    return false;
                }

                return $challenge->tasks->every(function ($task) use ($completedTaskSubmissions): bool {
                    $submission = $completedTaskSubmissions->get($task->id);

                    return $submission
                        && (int) $submission->challenge_id === (int) $task->challenge_id
                        && $submission->ai_score !== null
                        && $submission->ai_evaluated_at !== null;
                });
            })
            ->values();

        /** @var EloquentCollection<int, EvaluationSlot> $openSlots */
        $openSlots = EvaluationSlot::with('evaluator')
            ->where('status', 'open')
            ->where('end_date', '>', now())
            ->where('evaluator_id', '!=', $userId)
            ->orderBy('start_date')
            ->get();
        $openSlots->each(function (EvaluationSlot $slot) use ($userId): void {
            $slot->setAttribute('available_start_times', $this->availableStartTimes($slot, $userId));
        });
        $openSlots = $openSlots->filter(fn (EvaluationSlot $slot): bool => $slot->available_start_times->isNotEmpty())->values();

        /** @var EloquentCollection<int, Appointment> $appointmentsToEvaluate */
        $appointmentsToEvaluate = Appointment::with([
            'user',
            'challenge.tasks',
            'submission.challenge',
            'submission.task',
        ])
            ->where('evaluator_id', $userId)
            ->where('status', 'booked')
            ->orderBy('start_date')
            ->get();

        $appointmentsToEvaluate->each(function ($appointment): void {
            /** @var Appointment $appointment */
            if ($appointment->challenge_id) {
                $submissions = ChallengeSubmission::with('task')
                    ->where('challenge_id', $appointment->challenge_id)
                    ->where('user_id', $appointment->user_id)
                    ->whereNotNull('challenge_task_id')
                    ->whereNotNull('task_completed_at')
                    ->orderByDesc('id')
                    ->get()
                    ->unique('challenge_task_id')
                    ->sortBy('challenge_task_id')
                    ->values();
            } else {
                $submissions = collect([$appointment->submission?->load('task')])->filter()->values();
            }

            $appointment->setAttribute('review_submissions', $submissions);
        });

        app(PeerEvaluationNotificationService::class)->notifyStarted();
        $hideMeetingUnlessActive = function ($appointment): void {
            if ($appointment->status !== 'booked' || $appointment->start_date->isFuture() || $appointment->end_date->isPast()) {
                $appointment->setAttribute('google_meet_link', null);
            }
            $appointment->makeVisible('google_meet_link');
        };
        $appointmentsToEvaluate->each($hideMeetingUnlessActive);

        $data = [
            'member' => $user,
            'eligibleChallenges' => $eligibleChallenges,
            'humanCriteria' => Appointment::humanEvaluationCriteria(),
            'openSlots' => $openSlots,
            'mySlots' => EvaluationSlot::where('evaluator_id', $userId)
                ->where('status', 'open')
                ->where('end_date', '>', now())
                ->orderBy('start_date')
                ->get(),
            'appointmentsToEvaluate' => $appointmentsToEvaluate,
            'myAppointments' => Appointment::with([
                'evaluator',
                'challenge',
                'submission.challenge',
                'submission.task',
            ])
                ->where('user_id', $userId)
                ->latest('start_date')
                ->get()->each($hideMeetingUnlessActive),
        ];
        return response()->json($data);
    }

    public function storeSlot(Request $request)
    {
        $data = $request->validate([
            'start_date' => ['required', 'date', 'after:now'],
            'end_date' => ['required', 'date', 'after:start_date'],
            'google_meet_link' => ['nullable', 'url', 'regex:#^https://meet\\.google\\.com/[a-z0-9-]+#i'],
        ]);
        $start = Carbon::parse($data['start_date']);
        $end = Carbon::parse($data['end_date']);
        $duration = (int) $start->diffInMinutes($end);
        $latestAllowed = now()->addDays(self::SLOT_MAX_DAYS_AHEAD);

        if ($start->greaterThan($latestAllowed) || $end->greaterThan($latestAllowed)) {
            throw ValidationException::withMessages([
                'start_date' => 'Evaluation slots must be within the next five days.',
            ]);
        }

        if ($duration < self::APPOINTMENT_MINUTES || $duration > self::SLOT_MAX_MINUTES || $duration % self::APPOINTMENT_MINUTES !== 0) {
            throw ValidationException::withMessages([
                'end_date' => 'A slot must be 15 minutes to 2 hours long, in 15-minute increments.',
            ]);
        }

        DB::transaction(function () use ($request, $start, $end, $data): void {
            $userId = $request->user()->id;
            $slotOverlap = EvaluationSlot::where('evaluator_id', $userId)
                ->whereIn('status', ['open', 'booked'])
                ->where('start_date', '<', $end)
                ->where('end_date', '>', $start)
                ->exists();
            $appointmentOverlap = Appointment::where('status', 'booked')
                ->where(fn ($query) => $query->where('evaluator_id', $userId)->orWhere('user_id', $userId))
                ->where('start_date', '<', $end)
                ->where('end_date', '>', $start)
                ->exists();

            if ($slotOverlap || $appointmentOverlap) {
                throw ValidationException::withMessages([
                    'start_date' => 'You already have an evaluation slot or appointment during that time.',
                ]);
            }

            EvaluationSlot::create([
                'evaluator_id' => $userId,
                'start_date' => $start,
                'end_date' => $end,
                'status' => 'open',
                'google_meet_link' => $data['google_meet_link'] ?? null,
            ]);
        });

        return response()->json(['message' => 'Your evaluation slot is open for 15-minute bookings.']);
    }

    public function destroySlot(Request $request, EvaluationSlot $slot)
    {
        abort_unless((int) $slot->evaluator_id === (int) $request->user()->id, 404);
        abort_unless($slot->status === 'open', 409, 'Only open slots can be removed.');

        $slot->delete();

        return response()->json(['message' => 'Your remaining open slot time was removed.']);
    }

    public function book(Request $request, EvaluationSlot $slot)
    {
        $data = $request->validate([
            'challenge_id' => ['required', 'integer', 'exists:challenges,id'],
            'appointment_start' => ['required', 'date'],
        ]);
        $appointmentStart = Carbon::parse($data['appointment_start']);
        $appointmentEnd = $appointmentStart->copy()->addMinutes(self::APPOINTMENT_MINUTES);

        $appointment = null;
        DB::transaction(function () use ($request, $slot, $data, $appointmentStart, $appointmentEnd, &$appointment): void {
            $slot = EvaluationSlot::whereKey($slot->id)->lockForUpdate()->firstOrFail();
            abort_unless($slot->status === 'open' && $slot->end_date->isFuture(), 409, 'This evaluation slot is no longer available.');
            abort_if((int) $slot->evaluator_id === (int) $request->user()->id, 403, 'You cannot book your own evaluation slot.');
            abort_unless($appointmentStart->isFuture(), 409, 'Choose a future 15-minute time.');

            $isSlotInterval = false;
            $cursor = $slot->start_date->copy();
            while ($cursor->copy()->addMinutes(self::APPOINTMENT_MINUTES)->lessThanOrEqualTo($slot->end_date)) {
                if ($cursor->equalTo($appointmentStart)) {
                    $isSlotInterval = true;
                    break;
                }
                $cursor->addMinutes(self::APPOINTMENT_MINUTES);
            }

            abort_unless($isSlotInterval && $appointmentEnd->lessThanOrEqualTo($slot->end_date), 422, 'Choose one of the available 15-minute times in this slot.');

            $challenge = Challenge::whereKey($data['challenge_id'])->lockForUpdate()->firstOrFail();
            $tasks = $challenge->tasks()->orderBy('id')->get();
            abort_if($tasks->isEmpty(), 409, 'This challenge does not have any tasks to review.');

            $latestSubmissions = ChallengeSubmission::query()
                ->where('challenge_id', $challenge->id)
                ->where('user_id', $request->user()->id)
                ->whereNotNull('challenge_task_id')
                ->whereNotNull('task_completed_at')
                ->orderByDesc('id')
                ->lockForUpdate()
                ->get()
                ->unique('challenge_task_id')
                ->keyBy('challenge_task_id');

            foreach ($tasks as $task) {
                $submission = $latestSubmissions->get($task->id);
                if (! $submission || $submission->ai_score === null || $submission->ai_evaluated_at === null) {
                    throw ValidationException::withMessages([
                        'challenge_id' => 'Complete every task and wait for each AI evaluation before booking a human review.',
                    ]);
                }
            }

            $passingEvaluations = Appointment::where('challenge_id', $challenge->id)
                ->where('user_id', $request->user()->id)
                ->where('status', 'completed')
                ->where('human_score', '>=', self::PASSING_SCORE)
                ->count();
            if ($passingEvaluations >= self::PASSING_EVALUATIONS_REQUIRED) {
                throw ValidationException::withMessages([
                    'challenge_id' => 'You have already passed the three required human evaluations for this challenge.',
                ]);
            }

            if (Appointment::where('challenge_id', $challenge->id)
                ->where('user_id', $request->user()->id)
                ->where('status', 'booked')
                ->exists()) {
                throw ValidationException::withMessages([
                    'challenge_id' => 'This challenge already has a human evaluation booked.',
                ]);
            }

            $participantIds = [(int) $slot->evaluator_id, (int) $request->user()->id];
            /** @var EloquentCollection<int, User> $participants */
            $participants = User::whereIn('id', $participantIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');
            $learner = $participants->get($request->user()->id);
            $evaluator = $participants->get($slot->evaluator_id);

            if (! $learner || ! $evaluator || $learner->available_evaluation_points < 1) {
                throw ValidationException::withMessages([
                    'challenge_id' => 'You need at least one available evaluation point to book a human review.',
                ]);
            }

            $busy = Appointment::whereIn('status', ['booked', 'completed'])
                ->where(fn ($query) => $query->whereIn('evaluator_id', $participantIds)->orWhereIn('user_id', $participantIds))
                ->where('start_date', '<', $appointmentEnd)
                ->where('end_date', '>', $appointmentStart)
                ->exists();
            $userHasOpenSlot = EvaluationSlot::where('evaluator_id', $request->user()->id)
                ->whereIn('status', ['open', 'booked'])
                ->where('start_date', '<', $appointmentEnd)
                ->where('end_date', '>', $appointmentStart)
                ->exists();

            if ($busy || $userHasOpenSlot) {
                throw ValidationException::withMessages([
                    'appointment_start' => 'You or the evaluator already has an appointment or open slot during this time.',
                ]);
            }

            $learner->evaluation_points--;
            $learner->save();
            $evaluator->evaluation_points++;
            $evaluator->reserved_evaluation_points++;
            $evaluator->save();

            $appointment = Appointment::create([
                'start_date' => $appointmentStart,
                'end_date' => $appointmentEnd,
                'evaluator_id' => $slot->evaluator_id,
                'user_id' => $learner->id,
                'challenge_id' => $challenge->id,
                'evaluation_slot_id' => $slot->id,
                'google_meet_link' => $slot->google_meet_link,
                'status' => 'booked',
                'evaluation_point_status' => 'held',
            ]);

            $this->refreshSlotStatus($slot);
            $learner->notify(new SmartCoachNotification('Human evaluation scheduled', 'Your human evaluation appointment has been booked.', 'evaluation_scheduled', $appointment->id, 'appointment'));
            $evaluator->notify(new SmartCoachNotification('Human evaluation scheduled', 'A learner booked one of your evaluation slots.', 'evaluation_scheduled', $appointment->id, 'appointment'));
            User::where('role', 'admin')->each(fn (User $admin) => $admin->notify(new SmartCoachNotification('Human evaluation scheduled', 'A human evaluation appointment was booked.', 'evaluation_scheduled', $appointment->id, 'appointment')));
        });

        return response()->json(['appointment' => $appointment->fresh(), 'message' => 'Your 15-minute human evaluation is booked.'], 201);
    }

    public function cancel(Request $request, Appointment $appointment)
    {
        DB::transaction(function () use ($request, $appointment): void {
            $appointment = Appointment::whereKey($appointment->id)->lockForUpdate()->firstOrFail();
            $requesterId = (int) $request->user()->id;
            $isEvaluator = (int) $appointment->evaluator_id === $requesterId;
            $isLearner = (int) $appointment->user_id === $requesterId;

            abort_unless($isEvaluator || $isLearner, 404);
            abort_unless($appointment->status === 'booked', 409, 'Only booked appointments can be cancelled.');
            abort_unless($appointment->canBeCancelledAt(Carbon::now()), 409, 'Appointments can be cancelled up to 15 minutes before they start, or after the first 15 minutes.');

            /** @var EloquentCollection<int, User> $participants */
            $participants = User::whereIn('id', [(int) $appointment->evaluator_id, (int) $appointment->user_id])
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');
            $evaluator = $participants->get($appointment->evaluator_id);
            $learner = $participants->get($appointment->user_id);

            if ($appointment->evaluation_point_status === 'held') {
                abort_unless(
                    $evaluator
                    && $learner
                    && $evaluator->reserved_evaluation_points > 0
                    && $evaluator->evaluation_points > 0,
                    409,
                    'The appointment evaluation point could not be settled. Contact an administrator.',
                );

                $evaluator->reserved_evaluation_points--;
                if ($isEvaluator) {
                    $evaluator->evaluation_points--;
                    $learner->evaluation_points++;
                    $appointment->evaluation_point_status = 'refunded';
                    $learner->save();
                } else {
                    $appointment->evaluation_point_status = 'released';
                }
                $evaluator->save();
            }

            $appointment->update([
                'status' => 'cancelled',
                'cancelled_by_id' => $requesterId,
                'cancelled_at' => now(),
                'evaluation_point_status' => $appointment->evaluation_point_status,
            ]);
            if ($slot = $appointment->slot) {
                $this->refreshSlotStatus($slot);
            }
        });

        return response()->json(['message' => 'The appointment was cancelled.']);
    }

    public function complete(Request $request, Appointment $appointment)
    {
        abort_unless((int) $appointment->evaluator_id === (int) $request->user()->id, 404);
        abort_unless($appointment->status === 'booked', 409, 'This evaluation cannot be completed.');
        abort_unless($appointment->canOpenEvaluationSheetAt(Carbon::now()), 409, 'The evaluation sheet opens when the appointment starts.');

        $data = $request->validate([
            'criteria' => ['sometimes', 'array'],
            'criteria.*' => ['boolean'],
            'feedback' => ['required', 'string', 'max:5000'],
        ]);
        $criteria = [];
        foreach (Appointment::humanEvaluationCriteria() as $index => $_criterion) {
            $criteria[] = filter_var($data['criteria'][$index] ?? false, FILTER_VALIDATE_BOOLEAN);
        }
        $humanScore = count(array_filter($criteria)) * self::POINTS_PER_CHECK;

        DB::transaction(function () use ($appointment, $data, $criteria, $humanScore): void {
            $appointment = Appointment::whereKey($appointment->id)->lockForUpdate()->firstOrFail();
            abort_unless($appointment->status === 'booked', 409, 'This evaluation has already been completed or cancelled.');
            abort_unless($appointment->canOpenEvaluationSheetAt(Carbon::now()), 409, 'The evaluation sheet opens when the appointment starts.');

            if ($appointment->challenge_id) {
                Challenge::whereKey($appointment->challenge_id)->lockForUpdate()->firstOrFail();
            }

            /** @var EloquentCollection<int, User> $participants */
            $participants = User::whereIn('id', [(int) $appointment->evaluator_id, (int) $appointment->user_id])
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');
            $evaluator = $participants->get($appointment->evaluator_id);
            $learner = $participants->get($appointment->user_id);

            abort_unless($evaluator && $learner, 409, 'An appointment participant no longer exists.');

            if ($appointment->evaluation_point_status === 'held') {
                abort_unless($evaluator->reserved_evaluation_points > 0, 409, 'The appointment evaluation point could not be settled. Contact an administrator.');
                $evaluator->reserved_evaluation_points--;
                $evaluator->save();
                $appointment->evaluation_point_status = 'released';
            }

            $appointment->update([
                'human_score' => $humanScore,
                'human_criteria' => $criteria,
                'feedback' => $data['feedback'],
                'status' => 'completed',
                'completed_at' => now(),
                'evaluation_point_status' => $appointment->evaluation_point_status,
            ]);
            $learner->notify(new SmartCoachNotification('Challenge evaluated', 'Your human evaluation is complete with a score of '.$humanScore.'/100.', 'challenge_evaluated', $appointment->id, 'appointment'));
            if ($slot = $appointment->slot) {
                $this->refreshSlotStatus($slot);
            }

            if ($appointment->challenge_id) {
                $latestSubmissions = ChallengeSubmission::query()
                    ->where('challenge_id', $appointment->challenge_id)
                    ->where('user_id', $appointment->user_id)
                    ->whereNotNull('challenge_task_id')
                    ->whereNotNull('task_completed_at')
                    ->orderByDesc('id')
                    ->get()
                    ->unique('challenge_task_id');

                foreach ($latestSubmissions as $submission) {
                    $submission->update(['status' => 'completed']);
                }

                $passingCount = Appointment::where('challenge_id', $appointment->challenge_id)
                    ->where('user_id', $appointment->user_id)
                    ->where('status', 'completed')
                    ->where('human_score', '>=', self::PASSING_SCORE)
                    ->count();

                if ($humanScore >= self::PASSING_SCORE && $passingCount === self::PASSING_EVALUATIONS_REQUIRED) {
                    $learner->coins += self::PASSING_CHALLENGE_COIN_REWARD;
                    $learner->notify(new SmartCoachNotification('Challenge reward received', 'You earned '.self::PASSING_CHALLENGE_COIN_REWARD.' coins for passing the required evaluations.', 'reward_received', $appointment->challenge_id, 'challenge'));
                }
            }

            $learner->save();
        });

        return response()->json(['message' => 'Your challenge-wide evaluation was saved.']);
    }

    private function availableStartTimes(EvaluationSlot $slot, ?int $learnerId = null)
    {
        $blockedAppointments = Appointment::whereIn('status', ['booked', 'completed'])
            ->where(function ($query) use ($slot, $learnerId): void {
                $query->where('evaluator_id', $slot->evaluator_id)
                    ->orWhere('user_id', $slot->evaluator_id);

                if ($learnerId !== null) {
                    $query->orWhere('evaluator_id', $learnerId)->orWhere('user_id', $learnerId);
                }
            })
            ->where('start_date', '<', $slot->end_date)
            ->where('end_date', '>', $slot->start_date)
            ->get(['start_date', 'end_date']);
        $times = collect();
        $now = now();
        $cursor = $slot->start_date->copy();

        while ($cursor->copy()->addMinutes(self::APPOINTMENT_MINUTES)->lessThanOrEqualTo($slot->end_date)) {
            $candidateEnd = $cursor->copy()->addMinutes(self::APPOINTMENT_MINUTES);
            $isBlockedByAppointment = $blockedAppointments->contains(function ($appointment) use ($candidateEnd, $cursor): bool {
                /** @var Appointment $appointment */
                return $appointment->start_date->lessThan($candidateEnd) && $appointment->end_date->greaterThan($cursor);
            });
            $isBlockedByLearnerSlot = $learnerId !== null && EvaluationSlot::where('evaluator_id', $learnerId)
                ->whereIn('status', ['open', 'booked'])
                ->where('start_date', '<', $candidateEnd)
                ->where('end_date', '>', $cursor)
                ->exists();

            if ($cursor->greaterThan($now) && ! $isBlockedByAppointment && ! $isBlockedByLearnerSlot) {
                $times->push($cursor->copy());
            }

            $cursor->addMinutes(self::APPOINTMENT_MINUTES);
        }

        return $times;
    }

    private function refreshSlotStatus(EvaluationSlot $slot): void
    {
        if ($slot->end_date->lessThanOrEqualTo(now())) {
            $slot->update(['status' => 'completed']);

            return;
        }

        $status = $this->availableStartTimes($slot)->isEmpty() ? 'booked' : 'open';
        $slot->update(['status' => $status]);
    }
}
