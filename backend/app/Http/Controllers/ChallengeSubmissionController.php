<?php

namespace App\Http\Controllers;

use App\Models\Challenge;
use App\Models\ChallengeSubmission;
use App\Models\ChallengeTask;
use App\Models\Appointment;
use App\Models\User;
use App\Notifications\SmartCoachNotification;
use App\Services\OllamaCodeEvaluationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class ChallengeSubmissionController extends Controller
{
    private const AI_PASSING_SCORE = 80;

    private const AI_PASS_XP_REWARD = 10;

    public function store(Request $request, Challenge $challenge, ChallengeTask $task, OllamaCodeEvaluationService $evaluator)
    {
        abort_unless(
            $challenge->status === 'published' || (int) $challenge->user_id === (int) $request->user()->id,
            404,
        );

        abort_unless((int) $task->challenge_id === (int) $challenge->id, 404);

        if (! $request->user()->hasPremiumAccess()
            && ChallengeSubmission::where('user_id', $request->user()->id)->whereDate('created_at', now()->toDateString())->exists()) {
            throw ValidationException::withMessages([
                'plan' => 'Free accounts can submit one AI evaluation per day. Premium removes this daily limit.',
            ]);
        }

        $data = $request->validate([
            'submission_file' => ['required', 'file', 'max:2048', 'extensions:html,css,js,jsx,ts,tsx,vue,json,txt'],
        ]);

        $tasks = $challenge->tasks()->orderBy('id')->get();
        $taskIndex = $tasks->search(fn (ChallengeTask $challengeTask): bool => (int) $challengeTask->id === (int) $task->id);
        abort_if($taskIndex === false, 404);

        $previousTaskIds = $tasks->take($taskIndex)->pluck('id');
        $completedPreviousCount = $previousTaskIds->isEmpty()
            ? 0
            : ChallengeSubmission::where('user_id', $request->user()->id)
                ->where('challenge_id', $challenge->id)
                ->whereIn('challenge_task_id', $previousTaskIds)
                ->whereNotNull('task_completed_at')
                ->pluck('challenge_task_id')
                ->unique()
                ->count();

        if ($completedPreviousCount !== $previousTaskIds->count()) {
            throw ValidationException::withMessages([
                'submission_file' => 'Complete the previous task before submitting this one.',
            ]);
        }

        $file = $data['submission_file'];
        $code = file_get_contents($file->getRealPath());
        if ($code === false || trim($code) === '' || ! mb_check_encoding($code, 'UTF-8')) {
            throw ValidationException::withMessages([
                'submission_file' => 'Upload a non-empty UTF-8 source file.',
            ]);
        }
        if (mb_strlen($code) > 80000) {
            throw ValidationException::withMessages([
                'submission_file' => 'Keep the source file under 80,000 characters so the local AI model can review it.',
            ]);
        }

        $fileName = $file->getClientOriginalName();
        $extension = strtolower($file->getClientOriginalExtension());
        $filePath = $file->storeAs(
            'submissions/'.$request->user()->id,
            Str::ulid().'.'.$extension,
            'local',
        );
        if (! is_string($filePath)) {
            throw ValidationException::withMessages([
                'submission_file' => 'The uploaded file could not be saved. Please try again.',
            ]);
        }

        try {
            $submission = DB::transaction(function () use ($request, $challenge, $task, $filePath, $fileName, $code, $file): ChallengeSubmission {
                Challenge::whereKey($challenge->id)->lockForUpdate()->firstOrFail();

                abort_if(
                    Appointment::where('challenge_id', $challenge->id)
                        ->where('user_id', $request->user()->id)
                        ->where('status', 'booked')
                        ->exists(),
                    409,
                    'You cannot change challenge submissions while a human evaluation is booked.',
                );

                return $challenge->submissions()->create([
                    'challenge_task_id' => $task->id,
                    'user_id' => $request->user()->id,
                    'html_code' => '',
                    'submission_file_path' => $filePath,
                    'submission_file_name' => $fileName,
                    'submission_file_content' => $code,
                    'submission_file_size' => $file->getSize(),
                    'task_completed_at' => now(),
                    'status' => 'ai_pending',
                ]);
            });
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($filePath);

            throw $exception;
        }

        return $this->runEvaluation($submission, $evaluator);
    }

    public function evaluate(Request $request, ChallengeSubmission $submission, OllamaCodeEvaluationService $evaluator)
    {
        abort_unless((int) $submission->user_id === (int) $request->user()->id, 404);
        abort_unless($submission->challenge_task_id && $submission->submission_file_content !== null, 404);

        if ($submission->status !== 'ai_failed') {
            return response()->json(['submission' => $submission->load(['challenge', 'task'])]);
        }

        return $this->runEvaluation($submission, $evaluator);
    }

    public function show(Request $request, ChallengeSubmission $submission)
    {
        abort_unless((int) $submission->user_id === (int) $request->user()->id, 404);
        $submission->load(['challenge', 'task', 'appointment.evaluator']);
        $challengeAppointments = Appointment::with('evaluator')
            ->where('challenge_id', $submission->challenge_id)
            ->where('user_id', $request->user()->id)
            ->latest('id')
            ->get();

        $data = [
            'submission' => $submission,
            'challengeAppointments' => $challengeAppointments,
            'humanCriteria' => Appointment::humanEvaluationCriteria(),
        ];
        return response()->json($data);
    }

    private function runEvaluation(ChallengeSubmission $submission, OllamaCodeEvaluationService $evaluator)
    {
        set_time_limit(300);

        try {
            $result = $evaluator->evaluate(
                $submission->challenge()->firstOrFail(),
                $submission->task()->firstOrFail(),
                $submission->submission_file_name,
                $submission->submission_file_content,
            );

            DB::transaction(function () use ($submission, $result): void {
                $submission = ChallengeSubmission::whereKey($submission->id)->lockForUpdate()->firstOrFail();
                $submission->update([
                    'status' => $result['score'] >= self::AI_PASSING_SCORE ? 'peer_review' : 'evaluated',
                    'ai_score' => $result['score'],
                    'ai_description' => $result['description'],
                    'ai_strengths' => $result['strengths'],
                    'ai_weaknesses' => $result['weaknesses'],
                    'ai_evaluated_at' => now(),
                ]);

                if ($result['score'] >= self::AI_PASSING_SCORE && $submission->challenge_task_id) {
                    $user = User::whereKey($submission->user_id)->lockForUpdate()->firstOrFail();
                    $taskAlreadyRewarded = ChallengeSubmission::where('user_id', $submission->user_id)
                        ->where('challenge_task_id', $submission->challenge_task_id)
                        ->whereNotNull('ai_xp_awarded_at')
                        ->exists();

                    if (! $taskAlreadyRewarded) {
                        $user->xp += self::AI_PASS_XP_REWARD;
                        $previousLevel = (int) $user->level;
                        $user->level = max($previousLevel, 1 + intdiv((int) $user->xp, 100));
                        $user->save();
                        $submission->update(['ai_xp_awarded_at' => now()]);
                        $user->notify(new SmartCoachNotification('XP reward received', 'You earned '.self::AI_PASS_XP_REWARD.' XP for passing an AI evaluation.', 'xp_reward', $submission->id, 'submission'));
                        if ((int) $user->level > $previousLevel) {
                            $user->notify(new SmartCoachNotification('Level up!', 'You reached level '.$user->level.'. Keep building to unlock more rewards.', 'level_up', $user->level, 'level'));
                        }
                    }
                }
            });
        } catch (RuntimeException $exception) {
            $submission->update(['status' => 'ai_failed']);

            return response()->json(['message' => $exception->getMessage(), 'submission' => $submission->fresh()], 503);
        }

        return response()->json(['submission' => $submission->fresh(['challenge', 'task']), 'message' => 'The submission was evaluated.']);
    }
}
