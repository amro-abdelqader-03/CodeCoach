<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Challenge;
use App\Models\ChallengeSubmission;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class AdminReportService
{
    public function generate(int $days = 30): array
    {
        $now = CarbonImmutable::now();
        $start = $days === 365
            ? $now->startOfMonth()->subMonths(11)
            : $now->subDays($days - 1)->startOfDay();
        $end = $now;
        $buckets = $this->buckets($start, $end, $days);

        $users = User::query()
            ->where('role', 'user')
            ->whereBetween('created_at', [$start, $end])
            ->get(['created_at']);
        foreach ($users as $user) {
            foreach ($buckets as $index => $bucket) {
                $createdAt = CarbonImmutable::parse($user->created_at);
                if ($createdAt->greaterThanOrEqualTo($bucket['start']) && $createdAt->lessThan($bucket['next'])) {
                    $buckets[$index]['count']++;
                    break;
                }
            }
        }

        $maximumUsers = max(1, ...array_column($buckets, 'count'));
        $growth = array_map(fn (array $bucket): array => [
            'label' => $bucket['label'],
            'count' => $bucket['count'],
            'height' => $bucket['count'] === 0 ? 0 : max(6, (int) round($bucket['count'] / $maximumUsers * 100)),
        ], $buckets);

        $difficultyCounts = Challenge::query()
            ->whereBetween('created_at', [$start, $end])
            ->select('difficulty', DB::raw('COUNT(*) as total'))
            ->groupBy('difficulty')
            ->pluck('total', 'difficulty');
        $difficulties = collect(['easy', 'medium', 'hard'])->map(fn (string $difficulty): array => [
            'label' => ucfirst($difficulty),
            'count' => (int) $difficultyCounts->get($difficulty, 0),
        ])->all();

        $appointmentCounts = Appointment::query()
            ->whereBetween('start_date', [$start, $end])
            ->select('status', DB::raw('COUNT(*) as total'))
            ->groupBy('status')
            ->pluck('total', 'status');
        $appointmentStatuses = collect(['booked', 'completed', 'cancelled'])->map(fn (string $status): array => [
            'label' => ucfirst($status),
            'count' => (int) $appointmentCounts->get($status, 0),
        ])->all();

        $humanReviews = Appointment::query()
            ->where('status', 'completed')
            ->whereBetween('completed_at', [$start, $end]);
        $humanReviewCount = (clone $humanReviews)->count();
        $passingReviewCount = (clone $humanReviews)->where('human_score', '>=', 80)->count();
        $aiReviews = ChallengeSubmission::query()
            ->whereNotNull('ai_evaluated_at')
            ->whereBetween('ai_evaluated_at', [$start, $end]);

        return [
            'range' => $days,
            'range_label' => $days === 7 ? 'Last 7 days' : ($days === 365 ? 'Last 12 months' : 'Last 30 days'),
            'start_date' => $start->format('M j, Y'),
            'metrics' => [
                'new_users' => $users->count(),
                'new_challenges' => Challenge::whereBetween('created_at', [$start, $end])->count(),
                'ai_reviews' => (clone $aiReviews)->count(),
                'average_ai_score' => round((float) (clone $aiReviews)->whereNotNull('ai_score')->avg('ai_score'), 1),
                'human_reviews' => $humanReviewCount,
                'human_pass_rate' => $humanReviewCount > 0 ? round($passingReviewCount / $humanReviewCount * 100, 1) : 0,
            ],
            'user_growth' => $growth,
            'challenge_difficulty' => $difficulties,
            'appointment_statuses' => $appointmentStatuses,
            'recent_reviews' => Appointment::with(['user', 'evaluator', 'challenge'])
                ->where('status', 'completed')
                ->whereBetween('completed_at', [$start, $end])
                ->latest('completed_at')
                ->take(8)
                ->get(),
        ];
    }

    private function buckets(CarbonImmutable $start, CarbonImmutable $end, int $days): array
    {
        $buckets = [];
        $cursor = $start;

        while ($cursor->lessThanOrEqualTo($end)) {
            $next = $days === 365
                ? $cursor->addMonth()
                : $cursor->addDays($days === 30 ? 7 : 1);
            $displayEnd = $next->subSecond();
            if ($displayEnd->greaterThan($end)) {
                $displayEnd = $end;
            }
            $label = $days === 365
                ? $cursor->format('M Y')
                : ($days === 30 ? $cursor->format('M j').'–'.$displayEnd->format('M j') : $cursor->format('M j'));

            $buckets[] = [
                'start' => $cursor,
                'next' => $next,
                'label' => $label,
                'count' => 0,
            ];
            $cursor = $next;
        }

        return $buckets;
    }
}
