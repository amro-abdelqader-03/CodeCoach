<?php

namespace Tests\Feature;

use App\Models\Challenge;
use App\Models\User;
use Database\Seeders\ChallengeSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ChallengeLibraryTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeded_challenges_have_distinct_local_topic_covers_and_rerun_cleanly(): void
    {
        Storage::fake('public');
        $this->seed(UserSeeder::class);
        $this->seed(ChallengeSeeder::class);
        $this->seed(ChallengeSeeder::class);

        $challenges = Challenge::query()->get();
        $this->assertCount(12, $challenges);
        $this->assertCount(36, \App\Models\ChallengeTask::query()->get());
        $this->assertCount(12, $challenges->pluck('image')->unique());

        foreach ($challenges as $challenge) {
            $this->assertNotEmpty($challenge->image);
            Storage::disk('public')->assertExists($challenge->image);
        }
    }

    public function test_community_challenge_api_filters_and_paginates_on_the_server(): void
    {
        $viewer = User::factory()->create(['role' => 'user']);
        for ($index = 1; $index <= 14; $index++) {
            Challenge::create([
                'title' => sprintf('Practice Challenge %02d', $index),
                'description' => 'Practice responsive interface building and clear visual hierarchy.',
                'difficulty' => 'easy', 'status' => 'published', 'user_id' => null,
            ]);
        }
        Challenge::create(['title' => 'Practice Hard Challenge', 'description' => 'Practice responsive interface work.', 'difficulty' => 'hard', 'status' => 'published']);
        Challenge::create(['title' => 'Private to another filter', 'description' => 'A different subject.', 'difficulty' => 'easy', 'status' => 'published']);
        $viewer->challenges()->create(['title' => 'My private community entry', 'description' => 'Practice responsive interface work.', 'difficulty' => 'easy', 'status' => 'published']);

        $this->actingAs($viewer, 'user')
            ->getJson('/api/user/challenges')
            ->assertOk()
            ->assertJsonPath('challenges.per_page', 12)
            ->assertJsonPath('challenges.total', 16)
            ->assertJsonCount(12, 'challenges.data');

        $this->getJson('/api/user/challenges?q=Practice&difficulty=easy&sort=title_asc&per_page=12&page=1')
            ->assertOk()
            ->assertJsonPath('challenges.total', 14)
            ->assertJsonPath('challenges.current_page', 1)
            ->assertJsonPath('challenges.last_page', 2)
            ->assertJsonCount(12, 'challenges.data')
            ->assertJsonPath('challenges.data.0.title', 'Practice Challenge 01');

        $this->getJson('/api/user/challenges?q=Practice&difficulty=easy&sort=title_asc&per_page=12&page=2')
            ->assertOk()
            ->assertJsonPath('challenges.total', 14)
            ->assertJsonPath('challenges.current_page', 2)
            ->assertJsonCount(2, 'challenges.data')
            ->assertJsonPath('challenges.data.1.title', 'Practice Challenge 14');
    }
}
