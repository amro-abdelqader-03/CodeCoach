@if ($paginator->hasPages())
    <nav role="navigation" aria-label="{{ __('Pagination Navigation') }}" class="flex items-center justify-center">
        <span class="sr-only">{{ __('Page :current of :last', ['current' => $paginator->currentPage(), 'last' => $paginator->lastPage()]) }}</span>
        <ul class="inline-flex items-center gap-2">
            <li>
                @if ($paginator->onFirstPage())
                    <span aria-current="page" aria-label="{{ __('Current page, page :page', ['page' => 1]) }}" class="inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-secondary/30 bg-secondary/10 px-3 text-sm font-medium text-secondary">1</span>
                @else
                    <a href="{{ $paginator->url(1) }}" aria-label="{{ __('Go to page :page', ['page' => 1]) }}" class="inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-white/10 bg-surface-container-high px-3 text-sm font-medium text-on-surface transition hover:bg-surface-container-highest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary">1</a>
                @endif
            </li>

            @if ($paginator->lastPage() > 2)
                <li aria-hidden="true"><span class="px-1 text-on-surface-variant">…</span></li>
            @endif

            <li>
                @if ($paginator->currentPage() === $paginator->lastPage())
                    <span aria-current="page" aria-label="{{ __('Current page, page :page', ['page' => $paginator->lastPage()]) }}" class="inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-secondary/30 bg-secondary/10 px-3 text-sm font-medium text-secondary">{{ $paginator->lastPage() }}</span>
                @else
                    <a href="{{ $paginator->url($paginator->lastPage()) }}" aria-label="{{ __('Go to page :page', ['page' => $paginator->lastPage()]) }}" class="inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-white/10 bg-surface-container-high px-3 text-sm font-medium text-on-surface transition hover:bg-surface-container-highest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary">{{ $paginator->lastPage() }}</a>
                @endif
            </li>
        </ul>
    </nav>
@endif
