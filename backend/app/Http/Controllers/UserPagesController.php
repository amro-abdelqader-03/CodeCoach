<?php

namespace App\Http\Controllers;

use App\Models\Challenge;
use App\Models\ChallengeSubmission;
use App\Models\Appointment;
use App\Models\ShopItem;
use App\Models\User;
use App\Notifications\SmartCoachNotification;
use App\Services\OllamaChallengeService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class UserPagesController extends Controller
{
    public function profile(Request $request)
    {
        $member = $request->user();
        $data = [
            'member' => $member,
            'challengeCount' => $member->challenges()->count(),
            'publishedChallengeCount' => $member->challenges()->where('status', 'published')->count(),
            'reviewsGiven' => Appointment::where('evaluator_id', $member->id)->where('status', 'completed')->count(),
            'reviewsReceived' => Appointment::where('user_id', $member->id)->where('status', 'completed')->count(),
            'activityCalendar' => $this->activityCalendar($member),
        ];
        return response()->json($data);
    }

    public function updateProfile(Request $request)
    {
        $member = $request->user();
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($member->id)],
            'profile_pic' => ['sometimes', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        $previousPicture = $member->profile_pic;
        $attributes = ['name' => $data['name'], 'email' => $data['email']];
        if ($request->hasFile('profile_pic')) {
            $attributes['profile_pic'] = $request->file('profile_pic')->store('profiles', 'public');
        }

        $member->fill($attributes)->save();
        if (! empty($attributes['profile_pic']) && $previousPicture && str_starts_with($previousPicture, 'profiles/')) {
            Storage::disk('public')->delete($previousPicture);
        }

        return response()->json([
            'message' => 'Profile updated.',
            'member' => $member->fresh(),
        ]);
    }

    private function activityCalendar(User $member): array
    {
        $timezone = config('app.timezone', 'UTC');
        $today = Carbon::now($timezone)->startOfDay();
        $start = $today->copy()->subMonths(11)->startOfMonth();
        $endExclusive = $today->copy()->addDay();
        $activityDays = [];

        $addGroupedRows = function ($rows, string $type) use (&$activityDays): void {
            foreach ($rows as $row) {
                $date = (string) $row->activity_date;
                $activityDays[$date] ??= ['completed_tasks' => 0, 'ai_evaluations' => 0, 'peer_reviews' => 0];
                $activityDays[$date][$type] = (int) $row->activity_count;
            }
        };

        $addGroupedRows(ChallengeSubmission::query()
            ->where('user_id', $member->id)
            ->whereNotNull('challenge_task_id')
            ->whereNotNull('task_completed_at')
            ->where('task_completed_at', '>=', $start)
            ->where('task_completed_at', '<', $endExclusive)
            ->selectRaw('DATE(task_completed_at) as activity_date, COUNT(*) as activity_count')
            ->groupBy('activity_date')
            ->get(), 'completed_tasks');

        $addGroupedRows(ChallengeSubmission::query()
            ->where('user_id', $member->id)
            ->whereNotNull('challenge_task_id')
            ->whereNotNull('ai_evaluated_at')
            ->where('ai_evaluated_at', '>=', $start)
            ->where('ai_evaluated_at', '<', $endExclusive)
            ->selectRaw('DATE(ai_evaluated_at) as activity_date, COUNT(*) as activity_count')
            ->groupBy('activity_date')
            ->get(), 'ai_evaluations');

        $addGroupedRows(Appointment::query()
            ->where('evaluator_id', $member->id)
            ->where('status', 'completed')
            ->whereNotNull('completed_at')
            ->where('completed_at', '>=', $start)
            ->where('completed_at', '<', $endExclusive)
            ->selectRaw('DATE(completed_at) as activity_date, COUNT(*) as activity_count')
            ->groupBy('activity_date')
            ->get(), 'peer_reviews');

        ksort($activityDays);
        $dailyTotals = [];
        foreach ($activityDays as $date => $counts) {
            $dailyTotals[$date] = array_sum($counts);
        }

        $currentCursor = $today->copy();
        if (! isset($dailyTotals[$currentCursor->toDateString()])) {
            $currentCursor->subDay();
        }
        $currentStreak = 0;
        while ($currentCursor->greaterThanOrEqualTo($start) && isset($dailyTotals[$currentCursor->toDateString()])) {
            $currentStreak++;
            $currentCursor->subDay();
        }

        $longestStreak = 0;
        $streak = 0;
        $cursor = $start->copy();
        while ($cursor->lessThanOrEqualTo($today)) {
            if (isset($dailyTotals[$cursor->toDateString()])) {
                $streak++;
                $longestStreak = max($longestStreak, $streak);
            } else {
                $streak = 0;
            }
            $cursor->addDay();
        }

        return [
            'start_date' => $start->toDateString(),
            'end_date' => $today->toDateString(),
            'days' => $activityDays,
            'total' => array_sum($dailyTotals),
            'current_streak' => $currentStreak,
            'longest_streak' => $longestStreak,
        ];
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
        $member = $request->user();
        $data = [
            'member' => $member,
            'items' => ShopItem::where('is_active', true)->latest()->paginate(60),
            'owned_item_ids' => $member->shopItems()->pluck('shop_items.id'),
            'equipped_item_ids' => $member->shopItems()->wherePivot('is_equipped', true)->pluck('shop_items.id'),
        ];
        return response()->json($data);
    }

    public function shopItem(ShopItem $item)
    {
        abort_unless($item->is_active, 404);
        return response()->json(['item' => $item]);
    }

    public function purchaseShopItem(Request $request, ShopItem $item)
    {
        $member = $request->user();
        $result = DB::transaction(function () use ($member, $item): array {
            $item = ShopItem::whereKey($item->id)->lockForUpdate()->firstOrFail();
            abort_unless($item->is_active, 404);
            $buyer = $member->newQuery()->whereKey($member->id)->lockForUpdate()->firstOrFail();
            if ($buyer->shopItems()->where('shop_item_id', $item->id)->exists()) {
                throw ValidationException::withMessages(['item' => 'You already own this item.']);
            }
            $balanceField = $item->currency === 'xp' ? 'xp' : 'coins';
            if ((int) $buyer->{$balanceField} < (int) $item->price) {
                throw ValidationException::withMessages(['balance' => 'You do not have enough '.strtoupper($item->currency).'.']);
            }
            $buyer->decrement($balanceField, $item->price);
            $buyer->shopItems()->attach($item->id);
            $buyer->notify(new SmartCoachNotification('Shop purchase complete', "You purchased {$item->name}.", 'shop_purchase', $item->id, 'shop_item'));
            return ['item' => $item, 'coins' => (int) $buyer->fresh()->coins, 'xp' => (int) $buyer->fresh()->xp];
        });

        return response()->json(['message' => 'Purchase successful.', ...$result], 201);
    }

    public function inventory(Request $request)
    {
        return response()->json(['items' => $request->user()->shopItems()->withPivot('is_equipped')->orderByPivot('created_at', 'desc')->get()]);
    }

    public function equipShopItem(Request $request, ShopItem $item)
    {
        $user = $request->user();
        $owned = $user->shopItems()->where('shop_item_id', $item->id)->exists();
        abort_unless($owned, 404, 'Purchase this item before equipping it.');
        abort_unless(in_array($item->type, ['theme', 'sticker', 'avatar'], true), 422, 'This item type cannot be equipped.');
        DB::transaction(function () use ($user, $item): void {
            if ($item->type === 'theme') {
                $equippedThemes = $user->shopItems()->where('type', 'theme')->wherePivot('is_equipped', true)->get();
                foreach ($equippedThemes as $equippedTheme) {
                    $user->shopItems()->updateExistingPivot($equippedTheme->id, ['is_equipped' => false]);
                }
            }
            $user->shopItems()->updateExistingPivot($item->id, ['is_equipped' => true]);
        });
        return response()->json(['message' => $item->type === 'theme' ? 'Theme applied.' : 'Item equipped.', 'item' => $item, 'equipped_item_ids' => $user->shopItems()->wherePivot('is_equipped', true)->pluck('shop_items.id')]);
    }

    public function challenges(Request $request)
    {
        $user = Auth::guard('user')->user();
        $filters = $request->validate([
            'q' => ['sometimes', 'nullable', 'string', 'max:255'],
            'difficulty' => ['sometimes', 'nullable', 'in:easy,medium,hard'],
            'sort' => ['sometimes', 'nullable', 'in:newest,oldest,title_asc,title_desc,difficulty'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:48'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);
        $publishedQuery = Challenge::with(['user', 'tasks'])
            ->where('status', 'published')
            ->when($user?->role === 'user', function ($query) use ($user): void {
                $query->where(function ($query) use ($user): void {
                    $query->whereNull('user_id')->orWhere('user_id', '!=', $user->id);
                });
            })
            ->when($filters['q'] ?? null, function ($query, string $search): void {
                $query->where(function ($query) use ($search): void {
                    $query->where('title', 'like', '%'.$search.'%')
                        ->orWhere('description', 'like', '%'.$search.'%');
                });
            })
            ->when($filters['difficulty'] ?? null, fn ($query, string $difficulty) => $query->where('difficulty', $difficulty));

        match ($filters['sort'] ?? 'newest') {
            'oldest' => $publishedQuery->orderBy('created_at')->orderBy('id'),
            'title_asc' => $publishedQuery->orderBy('title')->orderBy('id'),
            'title_desc' => $publishedQuery->orderByDesc('title')->orderByDesc('id'),
            'difficulty' => $publishedQuery->orderByRaw("CASE difficulty WHEN 'easy' THEN 1 WHEN 'medium' THEN 2 WHEN 'hard' THEN 3 ELSE 4 END")->orderBy('title'),
            default => $publishedQuery->latest()->orderByDesc('id'),
        };

        $published = $publishedQuery
            ->paginate((int) ($filters['per_page'] ?? 12))
            ->appends(array_filter([
                'q' => $filters['q'] ?? null,
                'difficulty' => $filters['difficulty'] ?? null,
                'sort' => $filters['sort'] ?? null,
                'per_page' => $filters['per_page'] ?? null,
            ], fn ($value) => $value !== null && $value !== ''));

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
        $user = Auth::guard('user')->user();
        $isOwner = $user?->role === 'user'
            && (int) $challenge->user_id === (int) $user->id;
        abort_unless($challenge->status === 'published' || $isOwner, 404);

        $userId = $user?->id ?? 0;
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
        if (! $request->user()->hasPremiumAccess()
            && $request->user()->challenges()->whereDate('created_at', now()->toDateString())->exists()) {
            throw ValidationException::withMessages([
                'plan' => 'Free accounts can create one challenge per day. Premium removes this daily limit.',
            ]);
        }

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

        User::where('role', 'admin')->each(fn (User $admin) => $admin->notify(new SmartCoachNotification('New challenge submitted', "{$challenge->title} is awaiting review.", 'challenge_submitted', $challenge->id, 'challenge')));

        return response()->json(['challenge' => $challenge->load('tasks'), 'message' => 'Your draft challenge is ready. Complete all tasks and pass three human evaluations to publish it.'], 201);
    }
}
