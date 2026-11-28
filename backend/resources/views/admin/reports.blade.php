@extends('layouts.admin')

@section('title', 'Reports')
@section('page-heading', 'Reports & Analytics')

@section('content')
<div class="admin-page space-y-6">
    <section class="admin-page-header">
        <div><p class="admin-eyebrow">Platform insights</p><h1 class="admin-page-heading">Reports</h1><p class="admin-page-description">Live activity from {{ $report['start_date'] }} through today.</p></div>
        <div class="flex flex-wrap gap-2">
            <form method="get" action="{{ route('admin.reports') }}" class="flex flex-wrap items-center gap-2">
                <label class="sr-only" for="report-range">Report time range</label>
                <select id="report-range" name="range" class="form-control min-w-40" onchange="this.form.submit()">
                    <option value="7" @selected($report['range'] === 7)>Last 7 days</option>
                    <option value="30" @selected($report['range'] === 30)>Last 30 days</option>
                    <option value="365" @selected($report['range'] === 365)>Last 12 months</option>
                </select>
                <button class="admin-button admin-button--secondary" type="submit">Update</button>
            </form>
            <a class="admin-link-button admin-link-button--primary" href="{{ route('admin.reports.export', ['range' => $report['range']]) }}"><span class="material-symbols-outlined text-lg" aria-hidden="true">download</span>Export CSV</a>
        </div>
    </section>

    <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Report metrics">
        @foreach ([
            [number_format($report['metrics']['new_users']), 'New users'],
            [number_format($report['metrics']['new_challenges']), 'Challenges created'],
            [number_format($report['metrics']['ai_reviews']), 'AI reviews'],
            [number_format($report['metrics']['average_ai_score'], 1), 'Average AI score'],
            [number_format($report['metrics']['human_reviews']), 'Human evaluations'],
            [number_format($report['metrics']['human_pass_rate'], 1).'%', 'Human pass rate'],
        ] as [$value, $label])
            <article class="admin-stat-card"><p class="text-sm text-on-surface-variant">{{ $label }} · {{ $report['range_label'] }}</p><p class="mt-3 font-headline-xl text-headline-xl font-semibold">{{ $value }}</p></article>
        @endforeach
    </section>

    <section class="grid gap-5 xl:grid-cols-2">
        <article class="admin-panel p-5">
            <div class="flex items-start justify-between"><div><h2 class="admin-panel-title">User growth</h2><p class="admin-panel-copy">New learner accounts by period</p></div><span class="material-symbols-outlined text-secondary" aria-hidden="true">trending_up</span></div>
            @php($maxGrowth = max(1, collect($report['user_growth'])->max('count')))
            <div class="mt-8 flex min-h-56 items-end gap-2 border-b border-l border-outline-variant/30 px-2 sm:gap-3">
                @forelse ($report['user_growth'] as $bucket)
                    <div class="flex min-w-0 flex-1 flex-col items-center justify-end gap-2" title="{{ $bucket['label'] }}: {{ $bucket['count'] }} users"><span class="text-xs text-on-surface-variant">{{ $bucket['count'] }}</span><div class="w-full rounded-t bg-gradient-to-t from-primary-container to-secondary" style="height: {{ $bucket['count'] === 0 ? 0 : max(8, (int) round($bucket['count'] / $maxGrowth * 150)) }}px"></div><span class="max-w-full truncate text-[10px] text-outline sm:text-xs">{{ $bucket['label'] }}</span></div>
                @empty
                    <p class="pb-4 text-sm text-on-surface-variant">No registration activity in this range.</p>
                @endforelse
            </div>
        </article>

        <article class="admin-panel p-5">
            <div class="flex items-start justify-between"><div><h2 class="admin-panel-title">Challenges by difficulty</h2><p class="admin-panel-copy">Challenges created in this range</p></div><span class="material-symbols-outlined text-primary" aria-hidden="true">bar_chart</span></div>
            @php($maxDifficulty = max(1, collect($report['challenge_difficulty'])->max('count')))
            <div class="mt-7 space-y-5">
                @foreach ($report['challenge_difficulty'] as $difficulty)
                    <div><div class="mb-2 flex justify-between text-sm"><span>{{ $difficulty['label'] }}</span><span class="font-label-mono text-secondary">{{ $difficulty['count'] }}</span></div><div class="h-2 rounded-full bg-surface-container-high"><div class="h-full rounded-full bg-gradient-to-r from-primary-container to-secondary" style="width: {{ $difficulty['count'] === 0 ? 0 : max(6, (int) round($difficulty['count'] / $maxDifficulty * 100)) }}%"></div></div></div>
                @endforeach
            </div>
            <div class="mt-7 border-t border-white/5 pt-5"><h3 class="text-sm font-semibold">Appointment activity</h3><div class="mt-3 flex flex-wrap gap-2">@foreach ($report['appointment_statuses'] as $status)<span class="admin-badge">{{ $status['label'] }}: {{ $status['count'] }}</span>@endforeach</div></div>
        </article>
    </section>

    <section class="admin-panel">
        <div class="admin-panel-header"><div><h2 class="admin-panel-title">Recent human evaluations</h2><p class="admin-panel-copy">Completed review records in {{ strtolower($report['range_label']) }}</p></div></div>
        <div class="overflow-x-auto">
            <table class="admin-table min-w-[42rem]">
                <thead><tr><th>Challenge</th><th>Learner</th><th>Evaluator</th><th>Score</th><th>Completed</th></tr></thead>
                <tbody>
                    @forelse ($report['recent_reviews'] as $review)
                        <tr><td>{{ $review->challenge?->title ?? 'General evaluation' }}</td><td>{{ $review->user?->name ?? 'Deleted user' }}</td><td>{{ $review->evaluator?->name ?? 'Deleted evaluator' }}</td><td><span class="admin-badge {{ $review->human_score >= 80 ? 'admin-badge--accent' : '' }}">{{ $review->human_score ?? 0 }}/100</span></td><td>{{ $review->completed_at?->format('M j, Y · H:i') ?? '—' }}</td></tr>
                    @empty
                        <tr><td colspan="5" class="py-8 text-center text-on-surface-variant">No completed human evaluations in this range.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </section>
</div>
@endsection
