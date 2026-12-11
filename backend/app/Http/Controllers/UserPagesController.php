<?php

namespace App\Http\Controllers;

use App\Models\Challenge;
use App\Models\ChallengeSubmission;
use App\Models\Appointment;
use App\Models\ShopItem;
use App\Services\OllamaChallengeService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class UserPagesController extends Controller
{
    public function profile(Request $request)
    {
        $member = $request->user();
        $member->setAttribute('available_evaluation_points', $member->available_evaluation_points);

        $data = [
            'member' => $member,
            'challengeCount' => $member->challenges()->count(),
            'publishedChallengeCount' => $member->challenges()->where('status', 'published')->count(),
            'reviewsGiven' => Appointment::where('evaluator_id', $member->id)->where('status', 'completed')->count(),
            'reviewsReceived' => Appointment::where('user_id', $member->id)->where('status', 'completed')->count(),
        ];
        return response()->json($data);
    }

    public function progress(Request $request)
    {
        $member = $request->user();
        $submissions = $member->submissions()->whereNotNull('challenge_task_id');
        $passingHumanEvaluations = Appointment::where('user_id', $member->id)
            ->where('status', 'completed')
            ->whereNotNull('challenge_id')
            ->where('human_score', '>=', 80)
            ->count();
        $passedChallenges = Appointment::where('user_id', $member->id)
            ->where('status', 'completed')
            ->whereNotNull('challenge_id')
            ->where('human_score', '>=', 80)
            ->select('challenge_id', DB::raw('COUNT(*) as passing_count'))
            ->groupBy('challenge_id')
            ->havingRaw('COUNT(*) >= 3')
            ->get()
            ->count();

        $data = [
            'member' => $member,
            'completedTasks' => (clone $submissions)->whereNotNull('task_completed_at')->distinct('challenge_task_id')->count('challenge_task_id'),
            'aiPasses' => (clone $submissions)->where('ai_score', '>=', 80)->distinct('challenge_task_id')->count('challenge_task_id'),
            'passingHumanEvaluations' => $passingHumanEvaluations,
            'passedChallenges' => $passedChallenges,
            'reviewsGiven' => Appointment::where('evaluator_id', $member->id)->where('status', 'completed')->count(),
            'recentSubmissions' => $member->submissions()->whereNotNull('challenge_task_id')->with(['challenge', 'task'])->latest()->take(5)->get(),
            'recentReviews' => Appointment::with(['challenge', 'evaluator'])
                ->where('user_id', $member->id)
                ->where('status', 'completed')
                ->latest('completed_at')
                ->take(5)
                ->get(),
        ];
        return response()->json($data);
    }

    public function shop(Request $request)
    {
        $data = [
            'member' => $request->user(),
            'items' => ShopItem::where('is_active', true)->latest()->paginate(12),
        ];
        return response()->json($data);
    }

    public function challenges(Request $request)
    {
        $user = $request->user();
        $published = Challenge::with(['user', 'tasks'])
            ->where('status', 'published')
            ->when($user?->role === 'user', function ($query) use ($user): void {
                $query->where(function ($query) use ($user): void {
                    $query->whereNull('user_id')->orWhere('user_id', '!=', $user->id);
                });
            })
            ->latest()
            ->get();

        $myChallenges = $user?->role === 'user'
            ? $user->challenges()->with([
                'user',
                'tasks.submissions' => fn ($query) => $query
                    ->where('user_id', $user->id)
                    ->whereNotNull('task_completed_at'),
            ])->withCount([
                'appointments as passing_human_evaluations_count' => fn ($query) => $query
                    ->where('user_id', $user->id)
                    ->where('status', 'completed')
                    ->where('human_score', '>=', 80),
            ])->latest()->get()
            : collect();

        $data = [
            'challenges' => $published,
            'myChallenges' => $myChallenges,
        ];
        return response()->json($data);
    }

    public function challenge(Request $request, Challenge $challenge)
    {
        $isOwner = $request->user()?->role === 'user'
            && (int) $challenge->user_id === (int) $request->user()->id;
        abort_unless($challenge->status === 'published' || $isOwner, 404);

        $userId = $request->user()?->id ?? 0;
        $challenge->load([
            'user',
            'tasks.submissions' => fn ($query) => $query->where('user_id', $userId)->latest(),
        ]);

        $previousTasksComplete = true;
        $taskProgress = $challenge->tasks->values()->map(function ($task) use (&$previousTasksComplete): array {
            $completed = $task->submissions->contains(fn ($submission): bool => $submission->task_completed_at !== null);
            $progress = [
                'task' => $task,
                'latestSubmission' => $task->submissions->first(),
                'completed' => $completed,
                'unlocked' => $previousTasksComplete,
            ];
            $previousTasksComplete = $previousTasksComplete && $completed;

            return $progress;
        });
        $allTasksComplete = $taskProgress->isNotEmpty() && $taskProgress->every(fn (array $progress): bool => $progress['completed']);
        $passingHumanEvaluations = $isOwner
            ? Appointment::where('challenge_id', $challenge->id)
                ->where('user_id', $userId)
                ->where('status', 'completed')
                ->where('human_score', '>=', 80)
                ->count()
            : 0;

        $data = compact('challenge', 'isOwner', 'taskProgress', 'allTasksComplete', 'passingHumanEvaluations');
        return response()->json($data);
    }

    public function publishChallenge(Request $request, Challenge $challenge)
    {
        DB::transaction(function () use ($request, $challenge): void {
            $challenge = Challenge::whereKey($challenge->id)->lockForUpdate()->firstOrFail();
            abort_unless((int) $challenge->user_id === (int) $request->user()->id, 404);
            abort_unless($challenge->status === 'draft', 409, 'Only draft challenges can be published.');

            $taskIds = $challenge->tasks()->pluck('id');
            $completedTaskIds = ChallengeSubmission::where('challenge_id', $challenge->id)
                ->where('user_id', $request->user()->id)
                ->whereIn('challenge_task_id', $taskIds)
                ->whereNotNull('task_completed_at')
                ->pluck('challenge_task_id')
                ->unique();

            if ($taskIds->isEmpty() || $completedTaskIds->count() !== $taskIds->count()) {
                throw ValidationException::withMessages([
                    'publish' => 'Complete every challenge task before publishing it.',
                ]);
            }

            $passingEvaluations = Appointment::where('challenge_id', $challenge->id)
                ->where('user_id', $request->user()->id)
                ->where('status', 'completed')
                ->where('human_score', '>=', 80)
                ->count();

            if ($passingEvaluations < 3) {
                throw ValidationException::withMessages([
                    'publish' => 'Pass three human evaluations with a score of 80 or higher before publishing this challenge.',
                ]);
            }

            $challenge->update(['status' => 'published']);
        });

        return response()->json(['message' => 'Your challenge is now published.', 'challenge' => $challenge->fresh()]);
    }

    public function storeChallenge(Request $request, OllamaChallengeService $covers)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:12000'],
            'difficulty' => ['required', 'in:easy,medium,hard'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'tasks' => ['required', 'array', 'size:3'],
            'tasks.*.description' => ['required', 'string', 'max:1200'],
            'tasks.*.skills' => ['nullable', 'string', 'max:500'],
        ]);

        $imagePath = $request->hasFile('image')
            ? $request->file('image')->store('challenges', 'public')
            : $covers->storeGeneratedCover($data['title'], $data['difficulty']);

        if (! is_string($imagePath) || $imagePath === '') {
            throw ValidationException::withMessages([
                'image' => 'The challenge cover image could not be saved. Please try again.',
            ]);
        }

        $challenge = DB::transaction(function () use ($request, $data, $imagePath): Challenge {
            $challenge = $request->user()->challenges()->create([
                'title' => $data['title'],
                'description' => $data['description'],
                'difficulty' => $data['difficulty'],
                'image' => $imagePath,
            ]);

            foreach ($data['tasks'] as $task) {
                $challenge->tasks()->create([
                    'description' => $task['description'],
                    'skills' => array_values(array_filter(array_map('trim', explode(',', $task['skills'] ?? '')))),
                    'status' => 'incomplete',
                ]);
            }

            return $challenge;
        });

        return response()->json(['challenge' => $challenge->load('tasks'), 'message' => 'Your draft challenge is ready. Complete all tasks and pass three human evaluations to publish it.'], 201);
    }
}
