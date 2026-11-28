@extends('layouts.app')

@section('title', 'Rewards shop')

@section('content')
<div class="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
    <header class="flex flex-wrap items-end justify-between gap-5">
        <div>
            <p class="admin-eyebrow">Rewards</p>
            <h1 class="mt-2 text-3xl font-semibold tracking-tight">Shop</h1>
            <p class="mt-2 max-w-2xl text-sm text-on-surface-variant">Browse the avatars and stickers available to unlock with your coins or experience points.</p>
        </div>
        <div class="flex flex-wrap gap-2" aria-label="Your shop balance">
            <span class="admin-badge admin-badge--accent">{{ number_format($member->coins) }} coins</span>
            <span class="admin-badge">{{ number_format($member->xp) }} XP</span>
        </div>
    </header>

    <section aria-labelledby="shop-items-heading">
        <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
                <h2 id="shop-items-heading" class="text-xl font-semibold">Available rewards</h2>
                <p class="mt-1 text-sm text-on-surface-variant">{{ $items->total() }} {{ $items->total() === 1 ? 'item' : 'items' }} in the catalog</p>
            </div>
            <a class="text-sm font-medium text-secondary transition hover:text-primary" href="{{ route('gamification') }}">View learning progress <span aria-hidden="true">→</span></a>
        </div>

        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            @forelse ($items as $item)
                <article class="group overflow-hidden rounded-2xl border border-white/10 bg-surface-container-low transition hover:-translate-y-1 hover:border-secondary/30">
                    <div class="relative overflow-hidden bg-surface-container-lowest">
                        <img src="{{ Storage::disk('public')->url($item->image) }}" alt="{{ $item->name }}" loading="lazy" class="h-52 w-full object-cover transition duration-300 group-hover:scale-[1.02]">
                        <span class="absolute left-3 top-3 rounded-full border border-white/10 bg-surface-container-lowest/90 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-on-surface">{{ ucfirst($item->type) }}</span>
                    </div>
                    <div class="p-5">
                        <h3 class="font-semibold">{{ $item->name }}</h3>
                        <div class="mt-4 flex items-center justify-between gap-3">
                            <span class="text-sm text-on-surface-variant">Unlock cost</span>
                            <span class="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-3 py-1.5 text-sm font-semibold {{ $item->currency === 'xp' ? 'text-tertiary' : 'text-secondary' }}">
                                <span class="material-symbols-outlined text-base" aria-hidden="true">{{ $item->currency === 'xp' ? 'bolt' : 'paid' }}</span>
                                {{ number_format($item->price) }} {{ strtoupper($item->currency) }}
                            </span>
                        </div>
                    </div>
                </article>
            @empty
                <div class="col-span-full rounded-2xl border border-dashed border-outline-variant/50 bg-surface-container-low p-10 text-center">
                    <span class="material-symbols-outlined text-4xl text-outline" aria-hidden="true">shopping_bag</span>
                    <h3 class="mt-3 font-semibold">No rewards are available yet</h3>
                    <p class="mt-1 text-sm text-on-surface-variant">Check back after new items are added to the catalog.</p>
                </div>
            @endforelse
        </div>

        @if ($items->hasPages())
            <div class="mt-6 rounded-xl border border-white/5 bg-surface-container-low px-4 py-4">
                {{ $items->links('vendor.pagination.first-last') }}
            </div>
        @endif
    </section>
</div>
@endsection
