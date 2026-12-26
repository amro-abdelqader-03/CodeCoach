<?php

namespace Database\Seeders;

use App\Models\Challenge;
use App\Models\ChallengeTask;
use App\Models\User;
use Illuminate\Database\Seeder;

class ChallengeSeeder extends Seeder
{
    public function run(): void
    {
        $authors = User::query()->whereIn('email', UserSeeder::learnerEmails())->orderBy('id')->get();
        $records = [
            ['Responsive Studio Landing Page', 'Create a polished studio landing page with a clear value proposition, service overview, social proof, and responsive calls to action. Keep the hierarchy readable from narrow phones through wide desktop screens.', 'easy', 'published', ['Build a semantic header and navigation with a compact mobile layout.', 'Create a hero with a clear heading, supporting copy, and primary action.', 'Add a responsive services section with consistent spacing.'], ['HTML', 'CSS', 'Responsive Design']],
            ['Accessible Account Sign In', 'Design and implement a focused sign-in screen for a learning product. The form should communicate labels and errors clearly, support keyboard navigation, and remain usable on compact screens.', 'easy', 'published', ['Build labeled email and password fields with visible focus states.', 'Add an accessible submit action and inline validation area.', 'Adapt the form layout for mobile and desktop.'], ['Forms', 'Accessibility', 'CSS']],
            ['Product Detail Experience', 'Build an e-commerce product page that helps shoppers understand a product quickly. Present imagery, price, options, availability, and a clear purchase action without crowding the layout.', 'medium', 'published', ['Create an image gallery with useful alternative text.', 'Present product details, price, options, and availability.', 'Implement a responsive purchase summary and action.'], ['UI Design', 'Responsive Design', 'JavaScript']],
            ['Learner Progress Workspace', 'Create a dashboard surface for a learner returning to a course. Make current progress, the next useful action, and recent learning activity easy to scan.', 'medium', 'published', ['Build a compact welcome and current-level summary.', 'Show learning progress with a labeled progress indicator.', 'Organize recent activity and next actions into a clear hierarchy.'], ['Dashboard UI', 'Data Visualization', 'CSS']],
            ['Portfolio Case Study Page', 'Present a frontend project as a concise case study. Explain the goal, show the finished work, and make the process and outcome easy to follow.', 'medium', 'published', ['Create a project introduction with role and outcome.', 'Arrange project media and process notes in a readable sequence.', 'Add responsive navigation and a clear contact action.'], ['Portfolio', 'Typography', 'Responsive Design']],
            ['Community Challenge Directory', 'Build a browsable directory for community challenges. Visitors should be able to compare challenge difficulty and topic, then open a useful detail view.', 'medium', 'published', ['Create challenge rows or cards with title, difficulty, and topic.', 'Add clear filter controls and empty results messaging.', 'Keep the directory usable on touch screens.'], ['Lists', 'Interaction Design', 'JavaScript']],
            ['Operations Admin Console', 'Create an administrative interface for reviewing users and published learning content. Favor a calm information hierarchy and make table actions understandable.', 'hard', 'published', ['Build a compact admin navigation and page heading.', 'Display a user table with clear status and role labels.', 'Add responsive overflow handling and visible action states.'], ['Admin UI', 'Tables', 'Accessibility']],
            ['Responsive Appointment Scheduler', 'Design an appointment scheduling interface with available dates, time options, and a clear booking summary. Keep the selected state obvious and prevent confusing choices.', 'hard', 'published', ['Present available days with a clear selected state.', 'Show only valid time options in a readable sequence.', 'Summarize the selection before the user confirms.'], ['Scheduling', 'Forms', 'Interaction Design']],
            ['Community Profile Page', 'Build a profile that communicates a learner’s identity and community contributions. Give personal information and recent activity distinct visual roles.', 'medium', 'published', ['Create a profile header with avatar fallback and identity details.', 'Show recent learning activity in chronological order.', 'Ensure the profile remains readable on mobile.'], ['Profile UI', 'CSS', 'Accessibility']],
            ['Course Resource Library', 'Create a resource library where learners can find reference material by topic and format. Keep the interface useful with a small result set and no results.', 'easy', 'published', ['Create resource rows with title, category, and format.', 'Add category filters and a useful empty state.', 'Provide keyboard-friendly links and controls.'], ['Content Design', 'HTML', 'CSS']],
            ['Interactive Pricing Selection', 'Build a pricing selection interface with two clear plans, concise feature descriptions, and an obvious current selection. Avoid unsupported billing claims.', 'medium', 'draft', ['Present plan names and prices with a clear hierarchy.', 'List plan features in concise, scannable language.', 'Make selection states accessible and responsive.'], ['Product UI', 'CSS', 'Accessibility']],
            ['Community Resource Showcase', 'Create a community page that presents useful learning resources and highlights a small set of recent contributions.', 'hard', 'archived', ['Structure contribution summaries with meaningful headings.', 'Use consistent spacing and accessible color contrast.', 'Create a responsive layout for resource links.'], ['Community', 'Layout', 'HTML']],
        ];

        foreach ($records as $index => [$title, $description, $difficulty, $status, $tasks, $skills]) {
            $challenge = Challenge::updateOrCreate(
                ['title' => $title],
                [
                    'description' => $description,
                    'difficulty' => $difficulty,
                    'status' => $status,
                    'user_id' => $authors[$index % $authors->count()]->id,
                    'image' => null,
                ],
            );

            foreach ($tasks as $taskIndex => $taskDescription) {
                ChallengeTask::updateOrCreate(
                    ['challenge_id' => $challenge->id, 'description' => $taskDescription],
                    ['skills' => array_values(array_unique([$skills[$taskIndex % count($skills)], 'Frontend'])), 'status' => 'incomplete'],
                );
            }
        }
    }
}
