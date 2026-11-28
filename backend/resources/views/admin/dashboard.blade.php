@extends('layouts.admin')

@section('title', 'Dashboard')
@section('page-heading', 'Dashboard')

@section('content')
<div class="admin-page" data-admin-dashboard data-api-url="{{ route('api.admin.dashboard') }}">
    <section class="admin-page-header">
        <div>
            <p class="admin-eyebrow">{{ now()->format('l, F j, Y') }}</p>
            <h1 class="admin-page-heading">Platform overview</h1>
            <p class="admin-page-description">Here’s a quick look at how Smart Coach is doing.</p>
        </div>
        <a href="{{ route('admin.reports') }}" class="admin-link-button admin-link-button--primary">
            <span class="material-symbols-outlined text-[18px]">bar_chart</span>
            View reports
        </a>
    </section>

    <p data-dashboard-error role="alert" class="rounded-xl border border-error/20 bg-error-container/20 px-4 py-3 text-sm text-error" hidden></p>

    <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Platform overview">
        @foreach ([['user_count', 'Users', 'group', 'Registered accounts'], ['challenge_count', 'Challenges', 'code_blocks', 'In the library'], ['appointment_count', 'Appointments', 'event', 'Scheduled sessions'], ['item_count', 'Shop items', 'shopping_bag', 'Available rewards']] as [$key, $label, $icon, $note])
            <article class="admin-stat-card">
                <div class="flex items-start justify-between gap-3">
                    <div>
                        <p class="text-sm text-on-surface-variant">{{ $label }}</p>
                        <p class="mt-3 font-headline-xl text-headline-xl font-semibold" data-dashboard-value="{{ $key }}" aria-live="polite">—</p>
                    </div>
                    <span class="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container-high text-secondary" aria-hidden="true">
                        <span class="material-symbols-outlined">{{ $icon }}</span>
                    </span>
                </div>
                <p class="mt-3 text-xs text-on-surface-variant">{{ $note }}</p>
            </article>
        @endforeach
    </section>

    <div class="grid gap-6 xl:grid-cols-2">
        <section class="admin-panel" aria-labelledby="appointments-heading">
            <div class="admin-panel-header">
                <div>
                    <h2 id="appointments-heading" class="font-headline-sm text-headline-sm font-semibold">Recent appointments</h2>
                    <p class="mt-1 text-sm text-on-surface-variant">Latest peer review sessions from the API.</p>
                </div>
                <a href="{{ route('admin.appointments') }}" class="text-sm font-medium text-secondary transition hover:text-primary">All appointments</a>
            </div>
            <ul class="divide-y divide-white/5" data-dashboard-appointments aria-live="polite" aria-busy="true">
                <li class="px-5 py-4 text-sm text-on-surface-variant">Loading appointments…</li>
            </ul>
        </section>

        <section class="admin-panel" aria-labelledby="activity-heading">
            <div class="admin-panel-header">
                <div>
                    <h2 id="activity-heading" class="font-headline-sm text-headline-sm font-semibold">Recent activity</h2>
                    <p class="mt-1 text-sm text-on-surface-variant">Latest learner accounts from the API.</p>
                </div>
                <a href="{{ route('admin.users') }}" class="text-sm font-medium text-secondary transition hover:text-primary">All users</a>
            </div>
            <ul class="divide-y divide-white/5" data-dashboard-recent-users aria-live="polite" aria-busy="true">
                <li class="px-5 py-4 text-sm text-on-surface-variant">Loading users…</li>
            </ul>
        </section>
    </div>
</div>
@endsection
