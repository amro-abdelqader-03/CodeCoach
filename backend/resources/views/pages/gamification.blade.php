@extends('layouts.app')

@section('title', 'Progress and rewards')

@section('content')
<div class="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
    <header><p class="admin-eyebrow">Learning journey</p><h1 class="mt-2 text-3xl font-semibold tracking-tight">Your progress</h1><p class="mt-2 text-sm text-on-surface-variant">Track your practice, feedback, and rewards over time.</p></header>

    <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Learning progress">
        @foreach ([[$member->level, 'Level'], [$member->xp, 'Experience points'], [$member->coins, 'Coins'], [$completedTasks, 'Tasks completed'], [$aiPasses, 'AI passes'], [$passingHumanEvaluations, 'Human evaluation passes'], [$passedChallenges, 'Challenges passed'], [$reviewsGiven, 'Peer reviews completed']] as [$value, $label])
            <article class="rounded-xl border border-white/5 bg-surface-container-low p-5"><p class="text-sm text-on-surface-variant">{{ $label }}</p><p class="mt-3 text-3xl font-semibold">{{ number_format($value) }}</p></article>
        @endforeach
    </section>

    <section class="grid gap-5 xl:grid-cols-2">
        <article class="rounded-2xl border border-white/10 bg-surface-container-low p-5 sm:p-6">
            <div class="flex items-start justify-between gap-3"><div><h2 class="text-lg font-semibold">Recent AI feedback</h2><p class="mt-1 text-sm text-on-surface-variant">Your latest challenge task submissions</p></div><a class="text-sm font-medium text-secondary hover:text-primary" href="{{ route('challenges.index') }}">Practice more →</a></div>
            <div class="mt-4 divide-y divide-white/5">
                @forelse ($recentSubmissions as $submission)
                    <a href="{{ route('ai-evaluation.result', $submission) }}" class="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div class="min-w-0"><p class="truncate text-sm font-medium">{{ $submission->challenge?->title ?? 'Challenge' }}</p><p class="mt-1 truncate text-xs text-on-surface-variant">{{ $submission->task?->description ?? 'Task submission' }}</p></div><span class="admin-badge {{ $submission->ai_score !== null && $submission->ai_score >= 80 ? 'admin-badge--accent' : '' }}">{{ $submission->ai_score !== null ? $submission->ai_score.'/100' : ucfirst(str_replace('_', ' ', $submission->status)) }}</span></a>
                @empty
                    <p class="py-4 text-sm text-on-surface-variant">Your AI feedback will appear here after your first task submission.</p>
                @endforelse
            </div>
        </article>

        <article class="rounded-2xl border border-white/10 bg-surface-container-low p-5 sm:p-6">
            <div><h2 class="text-lg font-semibold">Human evaluation history</h2><p class="mt-1 text-sm text-on-surface-variant">Challenge-wide reviews and pass results</p></div>
            <div class="mt-4 divide-y divide-white/5">
                @forelse ($recentReviews as $review)
                    <div class="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div class="min-w-0"><p class="truncate text-sm font-medium">{{ $review->challenge?->title ?? 'Challenge review' }}</p><p class="mt-1 text-xs text-on-surface-variant">Reviewed by {{ $review->evaluator?->name ?? 'a colleague' }} · {{ $review->completed_at?->diffForHumans() }}</p></div><span class="admin-badge {{ $review->human_score >= 80 ? 'admin-badge--accent' : '' }}">{{ $review->human_score }}/100</span></div>
                @empty
                    <p class="py-4 text-sm text-on-surface-variant">Complete all challenge tasks and AI reviews to unlock a human evaluation.</p>
                @endforelse
            </div>
        </article>
    </section>

    <section>
        <div class="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h2 class="text-xl font-semibold">Rewards shop</h2><p class="mt-1 text-sm text-on-surface-variant">Spend coins or XP on available rewards.</p></div><span class="admin-badge admin-badge--accent">{{ number_format($member->coins) }} coins</span></div>
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            @forelse ($items as $item)
                <article class="overflow-hidden rounded-xl border border-white/5 bg-surface-container-low"><img src="{{ Storage::disk('public')->url($item->image) }}" alt="{{ $item->name }}" class="h-40 w-full object-cover"><div class="p-4"><h3 class="font-medium">{{ $item->name }}</h3><p class="mt-1 text-sm text-on-surface-variant">{{ $item->price }} {{ strtoupper($item->currency) }}</p></div></article>
            @empty
                <p class="text-sm text-on-surface-variant">No rewards are available yet.</p>
            @endforelse
        </div>
    </section>
</div>
@endsection
