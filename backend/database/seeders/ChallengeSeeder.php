<?php

namespace Database\Seeders;

use App\Models\Challenge;
use App\Models\ChallengeTask;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class ChallengeSeeder extends Seeder
{
    public function run(): void
    {
        $authors = User::query()->whereIn('email', UserSeeder::learnerEmails())->orderBy('id')->get();
        $records = [
            ['Responsive Studio Landing Page', 'Create a polished studio landing page with a clear value proposition, service overview, social proof, and responsive calls to action. Keep the hierarchy readable from narrow phones through wide desktop screens.', 'easy', 'published', ['Build a semantic header and navigation with a compact mobile layout.', 'Create a hero with a clear heading, supporting copy, and primary action.', 'Add a responsive services section with consistent spacing.'], ['HTML', 'CSS', 'Responsive Design'], 'landing'],
            ['Accessible Account Sign In', 'Design and implement a focused sign-in screen for a learning product. The form should communicate labels and errors clearly, support keyboard navigation, and remain usable on compact screens.', 'easy', 'published', ['Build labeled email and password fields with visible focus states.', 'Add an accessible submit action and inline validation area.', 'Adapt the form layout for mobile and desktop.'], ['Forms', 'Accessibility', 'CSS'], 'auth'],
            ['Product Detail Experience', 'Build an e-commerce product page that helps shoppers understand a product quickly. Present imagery, price, options, availability, and a clear purchase action without crowding the layout.', 'medium', 'published', ['Create an image gallery with useful alternative text.', 'Present product details, price, options, and availability.', 'Implement a responsive purchase summary and action.'], ['UI Design', 'Responsive Design', 'JavaScript'], 'ecommerce'],
            ['Learner Progress Workspace', 'Create a dashboard surface for a learner returning to a course. Make current progress, the next useful action, and recent learning activity easy to scan.', 'medium', 'published', ['Build a compact welcome and current-level summary.', 'Show learning progress with a labeled progress indicator.', 'Organize recent activity and next actions into a clear hierarchy.'], ['Dashboard UI', 'Data Visualization', 'CSS'], 'dashboard'],
            ['Portfolio Case Study Page', 'Present a frontend project as a concise case study. Explain the goal, show the finished work, and make the process and outcome easy to follow.', 'medium', 'published', ['Create a project introduction with role and outcome.', 'Arrange project media and process notes in a readable sequence.', 'Add responsive navigation and a clear contact action.'], ['Portfolio', 'Typography', 'Responsive Design'], 'portfolio'],
            ['Community Challenge Directory', 'Build a browsable directory for community challenges. Visitors should be able to compare challenge difficulty and topic, then open a useful detail view.', 'medium', 'published', ['Create challenge rows or cards with title, difficulty, and topic.', 'Add clear filter controls and empty results messaging.', 'Keep the directory usable on touch screens.'], ['Lists', 'Interaction Design', 'JavaScript'], 'community'],
            ['Operations Admin Console', 'Create an administrative interface for reviewing users and published learning content. Favor a calm information hierarchy and make table actions understandable.', 'hard', 'published', ['Build a compact admin navigation and page heading.', 'Display a user table with clear status and role labels.', 'Add responsive overflow handling and visible action states.'], ['Admin UI', 'Tables', 'Accessibility'], 'admin'],
            ['Responsive Appointment Scheduler', 'Design an appointment scheduling interface with available dates, time options, and a clear booking summary. Keep the selected state obvious and prevent confusing choices.', 'hard', 'published', ['Present available days with a clear selected state.', 'Show only valid time options in a readable sequence.', 'Summarize the selection before the user confirms.'], ['Scheduling', 'Forms', 'Interaction Design'], 'responsive'],
            ['Community Profile Page', 'Build a profile that communicates a learner’s identity and community contributions. Give personal information and recent activity distinct visual roles.', 'medium', 'published', ['Create a profile header with avatar fallback and identity details.', 'Show recent learning activity in chronological order.', 'Ensure the profile remains readable on mobile.'], ['Profile UI', 'CSS', 'Accessibility'], 'profile'],
            ['Course Resource Library', 'Create a resource library where learners can find reference material by topic and format. Keep the interface useful with a small result set and no results.', 'easy', 'published', ['Create resource rows with title, category, and format.', 'Add category filters and a useful empty state.', 'Provide keyboard-friendly links and controls.'], ['Content Design', 'HTML', 'CSS'], 'library'],
            ['Interactive Pricing Selection', 'Build a pricing selection interface with two clear plans, concise feature descriptions, and an obvious current selection. Avoid unsupported billing claims.', 'medium', 'draft', ['Present plan names and prices with a clear hierarchy.', 'List plan features in concise, scannable language.', 'Make selection states accessible and responsive.'], ['Product UI', 'CSS', 'Accessibility'], 'pricing'],
            ['Community Resource Showcase', 'Create a community page that presents useful learning resources and highlights a small set of recent contributions.', 'hard', 'archived', ['Structure contribution summaries with meaningful headings.', 'Use consistent spacing and accessible color contrast.', 'Create a responsive layout for resource links.'], ['Community', 'Layout', 'HTML'], 'showcase'],
        ];

        foreach ($records as $index => [$title, $description, $difficulty, $status, $tasks, $skills, $cover]) {
            $challenge = Challenge::updateOrCreate(
                ['title' => $title],
                [
                    'description' => $description,
                    'difficulty' => $difficulty,
                    'status' => $status,
                    'user_id' => $authors[$index % $authors->count()]->id,
                    'image' => $this->storeCover($cover, $title),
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

    private function storeCover(string $kind, string $title): string
    {
        $path = "challenges/covers/{$kind}.svg";
        if (! Storage::disk('public')->put($path, $this->coverSvg($kind, $title))) {
            throw new RuntimeException("Could not write the challenge cover [{$path}].");
        }

        return $path;
    }

    private function coverSvg(string $kind, string $title): string
    {
        $visual = match ($kind) {
            'landing' => '<rect x="92" y="104" width="330" height="18" rx="9" fill="#e7f6fa"/><rect x="92" y="140" width="255" height="10" rx="5" fill="#6c828c"/><rect x="92" y="165" width="225" height="10" rx="5" fill="#526772"/><rect x="92" y="206" width="110" height="32" rx="8" fill="#20d9f2"/><rect x="490" y="94" width="230" height="158" rx="18" fill="#122b35" stroke="#247485"/><circle cx="610" cy="173" r="48" fill="#1c8192" opacity=".75"/><path d="M536 220l48-50 38 35 42-57 36 72" fill="none" stroke="#5de8f8" stroke-width="6" stroke-linecap="round"/>',
            'auth' => '<rect x="315" y="77" width="240" height="190" rx="16" fill="#121d24" stroke="#30424b"/><circle cx="435" cy="108" r="14" fill="#20d9f2"/><rect x="350" y="139" width="170" height="10" rx="5" fill="#dbe9ed"/><rect x="350" y="160" width="170" height="24" rx="6" fill="#0b1116" stroke="#2b414a"/><rect x="350" y="193" width="170" height="24" rx="6" fill="#0b1116" stroke="#2b414a"/><rect x="350" y="231" width="170" height="20" rx="6" fill="#20d9f2"/>',
            'ecommerce' => '<rect x="90" y="90" width="300" height="170" rx="14" fill="#16303a"/><path d="M126 223l75-90 52 58 42-45 63 77" fill="none" stroke="#54d8e9" stroke-width="6"/><circle cx="319" cy="123" r="14" fill="#8beefa"/><rect x="430" y="99" width="230" height="15" rx="7" fill="#e3f1f4"/><rect x="430" y="130" width="164" height="9" rx="4" fill="#71858d"/><rect x="430" y="153" width="185" height="9" rx="4" fill="#526873"/><rect x="430" y="190" width="86" height="18" rx="5" fill="#20d9f2"/><rect x="430" y="224" width="200" height="8" rx="4" fill="#30444c"/>',
            'dashboard' => '<rect x="72" y="78" width="92" height="184" rx="12" fill="#101a20" stroke="#283942"/><rect x="91" y="101" width="52" height="8" rx="4" fill="#20d9f2"/><rect x="91" y="127" width="52" height="7" rx="3" fill="#4c626b"/><rect x="91" y="150" width="45" height="7" rx="3" fill="#4c626b"/><rect x="91" y="173" width="50" height="7" rx="3" fill="#4c626b"/><rect x="185" y="80" width="170" height="55" rx="10" fill="#142129"/><rect x="371" y="80" width="170" height="55" rx="10" fill="#142129"/><rect x="557" y="80" width="170" height="55" rx="10" fill="#142129"/><rect x="185" y="151" width="542" height="111" rx="12" fill="#101a20" stroke="#263941"/><path d="M215 236l58-44 52 23 62-57 65 40 66-26 62 20 72-52" fill="none" stroke="#20d9f2" stroke-width="5" stroke-linecap="round"/><path d="M215 238h482" stroke="#34454c" stroke-width="2"/>',
            'portfolio' => '<rect x="92" y="95" width="265" height="19" rx="9" fill="#e6f3f6"/><rect x="92" y="132" width="230" height="9" rx="4" fill="#607680"/><rect x="92" y="155" width="195" height="9" rx="4" fill="#465e67"/><rect x="92" y="195" width="115" height="27" rx="6" fill="#183f49" stroke="#20d9f2"/><rect x="414" y="88" width="300" height="84" rx="13" fill="#17313a"/><rect x="414" y="187" width="142" height="78" rx="12" fill="#20343b"/><rect x="572" y="187" width="142" height="78" rx="12" fill="#122831"/><path d="M435 150l82-45 68 44 105-49" fill="none" stroke="#57d7e7" stroke-width="5"/>',
            'community' => '<rect x="96" y="83" width="612" height="34" rx="10" fill="#111c22" stroke="#2c4048"/><circle cx="117" cy="100" r="6" fill="#20d9f2"/><rect x="136" y="96" width="120" height="8" rx="4" fill="#647b84"/><rect x="96" y="134" width="182" height="122" rx="13" fill="#15252d"/><rect x="311" y="134" width="182" height="122" rx="13" fill="#18272e"/><rect x="526" y="134" width="182" height="122" rx="13" fill="#10232b"/><rect x="113" y="154" width="145" height="48" rx="8" fill="#1b404b"/><rect x="328" y="154" width="145" height="48" rx="8" fill="#263a40"/><rect x="543" y="154" width="145" height="48" rx="8" fill="#1c3540"/><rect x="113" y="218" width="108" height="8" rx="4" fill="#89a0a8"/><rect x="328" y="218" width="108" height="8" rx="4" fill="#89a0a8"/><rect x="543" y="218" width="108" height="8" rx="4" fill="#89a0a8"/>',
            'admin' => '<rect x="75" y="77" width="98" height="187" rx="12" fill="#111b21"/><rect x="91" y="101" width="65" height="8" rx="4" fill="#20d9f2"/><rect x="91" y="126" width="58" height="7" rx="3" fill="#465d66"/><rect x="91" y="149" width="58" height="7" rx="3" fill="#465d66"/><rect x="91" y="172" width="48" height="7" rx="3" fill="#465d66"/><rect x="195" y="79" width="500" height="34" rx="8" fill="#142129"/><rect x="195" y="128" width="500" height="27" rx="6" fill="#102029"/><rect x="195" y="166" width="500" height="27" rx="6" fill="#15232a"/><rect x="195" y="204" width="500" height="27" rx="6" fill="#102029"/><rect x="215" y="138" width="14" height="8" rx="4" fill="#20d9f2"/><rect x="215" y="176" width="14" height="8" rx="4" fill="#57c791"/><rect x="215" y="214" width="14" height="8" rx="4" fill="#d4a24b"/>',
            'responsive' => '<rect x="98" y="115" width="145" height="120" rx="14" fill="#12242c" stroke="#3a5963" stroke-width="4"/><rect x="115" y="132" width="111" height="12" rx="5" fill="#20d9f2"/><rect x="115" y="156" width="72" height="7" rx="3" fill="#70858d"/><rect x="115" y="174" width="86" height="7" rx="3" fill="#526b74"/><rect x="115" y="196" width="54" height="22" rx="5" fill="#205461"/><rect x="295" y="85" width="230" height="171" rx="15" fill="#121f26" stroke="#4a6670" stroke-width="4"/><rect x="314" y="106" width="192" height="12" rx="5" fill="#20d9f2"/><rect x="314" y="130" width="132" height="7" rx="3" fill="#70858d"/><rect x="314" y="150" width="166" height="7" rx="3" fill="#526b74"/><rect x="314" y="173" width="81" height="55" rx="8" fill="#1b3d48"/><rect x="408" y="173" width="98" height="55" rx="8" fill="#172b34"/><rect x="581" y="72" width="105" height="196" rx="16" fill="#121f26" stroke="#4a6670" stroke-width="4"/><rect x="597" y="93" width="73" height="9" rx="4" fill="#20d9f2"/><rect x="597" y="116" width="73" height="6" rx="3" fill="#70858d"/><rect x="597" y="136" width="73" height="6" rx="3" fill="#526b74"/><rect x="597" y="158" width="73" height="48" rx="6" fill="#1b3d48"/>',
            'profile' => '<circle cx="185" cy="136" r="48" fill="#1d4854" stroke="#20d9f2" stroke-width="4"/><circle cx="185" cy="124" r="16" fill="#b7d7df"/><path d="M155 163c8-24 52-24 60 0" fill="#6c919b"/><rect x="255" y="98" width="245" height="14" rx="7" fill="#e1eff2"/><rect x="255" y="126" width="180" height="8" rx="4" fill="#728992"/><rect x="255" y="149" width="145" height="8" rx="4" fill="#526a73"/><rect x="100" y="207" width="592" height="55" rx="10" fill="#111c22" stroke="#263d45"/><g fill="#20d9f2"><rect x="125" y="225" width="13" height="13" rx="3"/><rect x="147" y="225" width="13" height="13" rx="3" opacity=".4"/><rect x="169" y="225" width="13" height="13" rx="3" opacity=".7"/><rect x="191" y="225" width="13" height="13" rx="3" opacity=".25"/><rect x="213" y="225" width="13" height="13" rx="3" opacity=".85"/><rect x="235" y="225" width="13" height="13" rx="3" opacity=".5"/></g>',
            'library' => '<rect x="93" y="82" width="615" height="37" rx="10" fill="#111c22" stroke="#30434b"/><circle cx="115" cy="100" r="7" fill="none" stroke="#20d9f2" stroke-width="2"/><path d="M120 105l8 7" stroke="#20d9f2" stroke-width="2"/><rect x="93" y="135" width="615" height="35" rx="8" fill="#16252c"/><rect x="110" y="148" width="18" height="10" rx="3" fill="#20d9f2"/><rect x="146" y="149" width="190" height="8" rx="4" fill="#a0b3ba"/><rect x="644" y="147" width="42" height="13" rx="6" fill="#1b4650"/><rect x="93" y="181" width="615" height="35" rx="8" fill="#111e24"/><rect x="110" y="194" width="18" height="10" rx="3" fill="#9d7fe5"/><rect x="146" y="195" width="225" height="8" rx="4" fill="#a0b3ba"/><rect x="644" y="193" width="42" height="13" rx="6" fill="#1b4650"/><rect x="93" y="227" width="615" height="35" rx="8" fill="#16252c"/><rect x="110" y="240" width="18" height="10" rx="3" fill="#efac5a"/><rect x="146" y="241" width="165" height="8" rx="4" fill="#a0b3ba"/>',
            'pricing' => '<rect x="173" y="83" width="205" height="179" rx="15" fill="#111b21" stroke="#2a3b43"/><rect x="202" y="108" width="112" height="11" rx="5" fill="#cbdce1"/><rect x="202" y="137" width="86" height="22" rx="8" fill="#1d3038"/><rect x="202" y="179" width="130" height="7" rx="3" fill="#617780"/><rect x="202" y="201" width="145" height="7" rx="3" fill="#617780"/><rect x="202" y="228" width="105" height="18" rx="6" fill="#1e4651"/><rect x="412" y="75" width="205" height="190" rx="15" fill="#14252c" stroke="#20d9f2" stroke-width="2"/><rect x="441" y="101" width="112" height="11" rx="5" fill="#e3f4f7"/><rect x="441" y="130" width="86" height="22" rx="8" fill="#1a4d58"/><rect x="441" y="172" width="130" height="7" rx="3" fill="#78909a"/><rect x="441" y="194" width="145" height="7" rx="3" fill="#78909a"/><rect x="441" y="222" width="105" height="19" rx="6" fill="#20d9f2"/>',
            'showcase' => '<rect x="90" y="82" width="275" height="73" rx="12" fill="#163039"/><path d="M110 139l62-37 40 30 35-25 94 51" fill="none" stroke="#20d9f2" stroke-width="4"/><rect x="386" y="82" width="322" height="73" rx="12" fill="#111e24"/><rect x="408" y="101" width="155" height="8" rx="4" fill="#d9eaee"/><rect x="408" y="122" width="245" height="7" rx="3" fill="#627983"/><rect x="90" y="170" width="618" height="35" rx="8" fill="#14232a"/><circle cx="112" cy="187" r="7" fill="#20d9f2"/><rect x="132" y="183" width="182" height="7" rx="3" fill="#a4b7bd"/><rect x="90" y="216" width="618" height="35" rx="8" fill="#111e24"/><circle cx="112" cy="233" r="7" fill="#62c89c"/><rect x="132" y="229" width="229" height="7" rx="3" fill="#a4b7bd"/>',
            default => '',
        };
        $label = htmlspecialchars($title, ENT_QUOTES | ENT_XML1, 'UTF-8');

        return <<<SVG
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 340" role="img" aria-label="{$label} challenge cover">
  <defs><linearGradient id="back" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0b0f14"/><stop offset="1" stop-color="#14232b"/></linearGradient><radialGradient id="light"><stop stop-color="#20d9f2" stop-opacity=".28"/><stop offset="1" stop-color="#20d9f2" stop-opacity="0"/></radialGradient></defs>
  <rect width="800" height="340" rx="24" fill="url(#back)"/><circle cx="680" cy="70" r="195" fill="url(#light)"/><circle cx="116" cy="302" r="145" fill="url(#light)" opacity=".35"/>
  <g opacity=".12" stroke="#8defff"><path d="M0 40h800M0 300h800M60 0v340M740 0v340"/></g>
  <rect x="52" y="44" width="696" height="252" rx="18" fill="#0e171d" stroke="#2b3b43"/><circle cx="77" cy="63" r="4" fill="#fa6d76"/><circle cx="92" cy="63" r="4" fill="#efbd5c"/><circle cx="107" cy="63" r="4" fill="#4dc894"/><rect x="134" y="58" width="216" height="10" rx="5" fill="#24353d"/>
  {$visual}
</svg>
SVG;
    }
}
