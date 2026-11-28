@extends('layouts.app')

@section('title', 'My profile')

@section('content')
<div class="mx-auto max-w-5xl space-y-7 px-4 py-10 sm:px-6 lg:px-8">
    <header class="flex flex-wrap items-end justify-between gap-4"><div><p class="admin-eyebrow">Account</p><h1 class="mt-2 text-3xl font-semibold tracking-tight">My profile</h1><p class="mt-2 text-sm text-on-surface-variant">Your account details and contribution to Smart Coach.</p></div><a class="admin-link-button admin-link-button--secondary" href="{{ route('gamification') }}">View learning progress</a></header>

    <section class="flex flex-col gap-5 rounded-2xl border border-white/10 bg-surface-container-low p-5 sm:flex-row sm:items-center sm:p-7">
        @if ($member->profile_pic)
            <img src="{{ Storage::disk('public')->url($member->profile_pic) }}" alt="{{ $member->name }} profile" class="h-20 w-20 rounded-full object-cover">
        @else
            <span class="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary-container text-2xl font-semibold text-on-primary-container" aria-hidden="true">{{ strtoupper(substr($member->name, 0, 1)) }}</span>
        @endif
        <div class="min-w-0 flex-1"><h2 class="text-xl font-semibold">{{ $member->name }}</h2><p class="mt-1 break-all text-on-surface-variant">{{ $member->email }}</p><p class="mt-3 text-sm">{{ ucfirst($member->plan) }} plan <span class="px-1 text-outline">·</span> Joined {{ $member->created_at?->format('F Y') ?? 'recently' }}</p></div>
    </section>

    <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Account contribution">
        @foreach ([[$challengeCount, 'Challenges created'], [$publishedChallengeCount, 'Published challenges'], [$reviewsReceived, 'Human reviews received'], [$reviewsGiven, 'Reviews completed']] as [$value, $label])
            <article class="rounded-xl border border-white/5 bg-surface-container-low p-5"><p class="text-sm text-on-surface-variant">{{ $label }}</p><p class="mt-3 text-3xl font-semibold">{{ number_format($value) }}</p></article>
        @endforeach
    </section>

    <section class="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-4"><div><h2 class="text-lg font-semibold">Evaluation points</h2><p class="mt-1 text-sm text-on-surface-variant">Points help keep peer reviews balanced across the community.</p></div><a class="text-sm font-medium text-secondary hover:text-primary" href="{{ route('peer-evaluations.index') }}">Manage evaluations →</a></div>
        <div class="mt-5 grid gap-3 sm:grid-cols-2"><div class="rounded-xl bg-surface-container-high p-4"><p class="text-sm text-on-surface-variant">Available to book</p><p class="mt-2 text-2xl font-semibold">{{ number_format($member->available_evaluation_points) }}</p></div><div class="rounded-xl bg-surface-container-high p-4"><p class="text-sm text-on-surface-variant">Held for reviews you’ll evaluate</p><p class="mt-2 text-2xl font-semibold">{{ number_format($member->reserved_evaluation_points) }}</p></div></div>
    </section>

    <section class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-surface-container-low p-5 sm:p-6">
        <div><h2 class="font-semibold">Sign out</h2><p class="mt-1 text-sm text-on-surface-variant">End your Smart Coach session on this device.</p></div>
        <form method="post" action="{{ route('logout') }}">@csrf<button class="admin-button admin-button--danger" type="submit"><span class="material-symbols-outlined text-lg" aria-hidden="true">logout</span>Sign out</button></form>
    </section>
</div>
@endsection
