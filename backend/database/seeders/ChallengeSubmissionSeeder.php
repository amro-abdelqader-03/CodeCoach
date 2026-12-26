<?php

namespace Database\Seeders;

use App\Models\Challenge;
use App\Models\ChallengeSubmission;
use App\Models\User;
use Illuminate\Database\Seeder;

class ChallengeSubmissionSeeder extends Seeder
{
    public function run(): void
    {
        $users = User::query()->whereIn('email', UserSeeder::learnerEmails())->orderBy('email')->get()->values();
        $challengeTitles = [
            'Responsive Studio Landing Page', 'Accessible Account Sign In', 'Product Detail Experience',
            'Learner Progress Workspace', 'Portfolio Case Study Page', 'Community Challenge Directory',
            'Operations Admin Console', 'Responsive Appointment Scheduler', 'Community Profile Page',
            'Course Resource Library',
        ];
        $challenges = Challenge::query()->with('tasks')->whereIn('title', $challengeTitles)->orderBy('title')->get();
        $tasks = $challenges
            ->sortBy(fn (Challenge $challenge) => array_search($challenge->title, $challengeTitles, true))
            ->flatMap(fn (Challenge $challenge) => $challenge->tasks->sortBy('id')->map(fn ($task) => [$challenge, $task]))
            ->values();
        $xpByUser = [];

        foreach ($users as $userIndex => $user) {
            $number = $userIndex + 1;
            $completedCount = 3 + (($number * 7) % 27);
            $xp = 0;

            foreach ($tasks as $taskIndex => [$challenge, $task]) {
                $isCompleted = $taskIndex < $completedCount;
                if (! $isCompleted) {
                    continue;
                }

                $isInitialPeerPath = $number <= 12 && $challenge->title === 'Responsive Studio Landing Page';
                $shouldPass = $isInitialPeerPath || (($number + $taskIndex) % 4 !== 0);
                $aiFailed = ! $shouldPass && (($number + ($taskIndex * 3)) % 11 === 0);
                $aiPending = ! $shouldPass && ! $aiFailed && (($number + ($taskIndex * 5)) % 13 === 0);
                $status = $aiFailed ? 'ai_failed' : ($aiPending ? 'ai_pending' : ($shouldPass ? 'peer_review' : 'evaluated'));
                $score = $aiFailed || $aiPending ? null : ($shouldPass ? 84 + (($number + $taskIndex) % 17) : 55 + (($number + $taskIndex) % 24));
                $daysAgo = 1 + (($number * 11 + $taskIndex * 3) % 350);
                $taskCompletedAt = now()->subDays($daysAgo)->subHours(($number + $taskIndex) % 12);
                $evaluatedAt = $aiFailed || $aiPending ? null : $taskCompletedAt->copy()->addMinutes(20);

                ChallengeSubmission::updateOrCreate(
                    ['challenge_id' => $challenge->id, 'user_id' => $user->id, 'challenge_task_id' => $task->id],
                    [
                        'html_code' => "<main class=\"page-shell\">\n  <section aria-labelledby=\"page-title\">\n    <h1 id=\"page-title\">A considered interface</h1>\n    <p>Clear structure, useful details, and a responsive layout.</p>\n  </section>\n</main>",
                        'css_code' => ":root { color-scheme: dark; }\n.page-shell { width: min(100% - 2rem, 72rem); margin-inline: auto; }\nsection { display: grid; gap: 1rem; padding-block: 3rem; }",
                        'js_code' => null,
                        'submission_file_path' => null,
                        'submission_file_name' => null,
                        'submission_file_content' => null,
                        'submission_file_size' => null,
                        'task_completed_at' => $taskCompletedAt,
                        'status' => $status,
                        'ai_score' => $score,
                        'ai_description' => $score === null ? null : ($shouldPass ? 'The implementation meets the core task requirements and presents a coherent responsive structure.' : 'The implementation has a useful starting structure; several task requirements need another pass.'),
                        'ai_strengths' => $score === null ? null : ($shouldPass ? ['Semantic page structure', 'Consistent spacing', 'Responsive layout'] : ['Readable component structure']),
                        'ai_weaknesses' => $score === null ? null : ($shouldPass ? ['Consider testing additional viewport widths.'] : ['Complete the remaining requirements.', 'Review keyboard interaction and responsive behavior.']),
                        'ai_evaluated_at' => $evaluatedAt,
                        'ai_xp_awarded_at' => $shouldPass ? $evaluatedAt : null,
                        'created_at' => $taskCompletedAt,
                    ],
                );

                if ($shouldPass) {
                    $xp += 10;
                }
            }

            $xpByUser[$user->id] = $xp;
        }

        foreach ($xpByUser as $userId => $xp) {
            User::whereKey($userId)->update(['xp' => $xp, 'level' => 1 + intdiv($xp, 100)]);
        }
    }
}
