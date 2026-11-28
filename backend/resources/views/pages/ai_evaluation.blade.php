@extends('layouts.app')

@section('title', isset($submission) ? 'AI evaluation' : 'AI Coach')

@section('content')
<div class="mx-auto max-w-5xl space-y-7 px-4 py-10 sm:px-6 lg:px-8">
    @if (! isset($submission))
        @if (auth()->check() && auth()->user()->role === 'user')
            <header><p class="admin-eyebrow">Frontend learning assistant</p><h1 class="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">AI Coach</h1><p class="mt-3 max-w-2xl leading-7 text-on-surface-variant">Ask about frontend concepts, debugging, responsive layouts, or your challenge work. Replies come from the configured local Ollama model.</p></header>
            <section class="overflow-hidden rounded-2xl border border-white/10 bg-surface-container-low" aria-label="AI Coach chat">
                <div id="coach-messages" class="flex h-[min(60vh,38rem)] flex-col gap-4 overflow-y-auto p-4 sm:p-6" role="log" aria-live="polite" aria-relevant="additions text">
                    <article class="max-w-[90%] self-start rounded-2xl rounded-tl-sm border border-secondary/15 bg-surface-container-high p-4 sm:max-w-[80%]"><p class="text-xs font-semibold uppercase tracking-wide text-secondary">Smart Coach</p><p class="mt-2 whitespace-pre-wrap text-sm leading-6">Hi! What are you working on? Share a question or a small code example and we’ll work through it together.</p></article>
                </div>
                <div class="border-t border-white/10 p-4 sm:p-5">
                    <form id="coach-form" action="{{ route('ai-coach.chat') }}" method="post" class="flex flex-col gap-3 sm:flex-row sm:items-end">@csrf<label class="sr-only" for="coach-message">Your message</label><textarea id="coach-message" name="message" rows="2" maxlength="4000" required placeholder="Ask a frontend question…" class="form-control min-h-14 flex-1 resize-y"></textarea><button id="coach-send" class="admin-button admin-button--primary min-h-12 justify-center" type="submit"><span class="material-symbols-outlined text-lg" aria-hidden="true">send</span><span>Send</span></button></form>
                    <div class="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-outline"><p id="coach-status" role="status" aria-live="polite">Replies use your local Ollama model.</p><span>Up to 4,000 characters per message</span></div>
                </div>
            </section>
            <a class="inline-flex text-sm font-medium text-secondary hover:text-primary" href="{{ route('challenges.index') }}">Explore challenges →</a>
        @else
            <section class="rounded-2xl border border-secondary/20 bg-surface-container-low p-6 sm:p-10"><p class="admin-eyebrow">Frontend learning assistant</p><h1 class="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">AI Coach</h1><p class="mt-4 max-w-2xl leading-7 text-on-surface-variant">Sign in with a learner account to chat with the local Ollama-powered coach.</p><a class="admin-link-button admin-link-button--primary mt-6" href="{{ route('login') }}">Sign in to chat</a></section>
        @endif
    @else
        @php($challengeAppointments = $challengeAppointments ?? collect($submission->appointment ? [$submission->appointment] : []))
        @php($peerAppointment = $challengeAppointments->first())
        <a href="{{ route('challenges.show', $submission->challenge) }}" class="inline-flex items-center gap-2 text-sm font-medium text-secondary hover:text-primary"><span class="material-symbols-outlined text-lg" aria-hidden="true">arrow_back</span>{{ $submission->challenge->title }}</a>
        <header><p class="admin-eyebrow">AI code review</p><h1 class="mt-2 text-3xl font-semibold tracking-tight">Task evaluation</h1><p class="mt-2 text-on-surface-variant">{{ $submission->challenge->title }} · {{ $submission->task?->description }} · Submitted {{ $submission->created_at->diffForHumans() }}</p></header>

        @if (session('evaluation_error'))
            <div role="alert" class="rounded-xl border border-error/25 bg-error-container/20 p-4 text-sm text-error">{{ session('evaluation_error') }} Your code is saved; you can retry the review.</div>
        @endif

        <details class="rounded-xl border border-white/10 bg-surface-container-low"><summary class="cursor-pointer px-4 py-3 text-sm font-medium">Uploaded file: {{ $submission->submission_file_name ?? 'Source file' }}</summary><pre class="max-h-96 overflow-auto whitespace-pre-wrap break-words border-t border-white/5 p-4 text-xs leading-5 text-on-surface-variant"><code>{{ $submission->submission_file_content }}</code></pre></details>

        @if ($submission->status === 'ai_failed')
            <div class="rounded-xl border border-tertiary/25 bg-tertiary/10 p-5"><h2 class="font-semibold">Evaluation not available yet</h2><p class="mt-2 text-sm text-on-surface-variant">The local AI service could not complete the review. Your submission has been saved.</p><form method="post" action="{{ route('submissions.evaluate', $submission) }}" class="mt-4">@csrf<button class="admin-button admin-button--primary" type="submit">Try again</button></form></div>
        @elseif ($submission->ai_score !== null)
            <section class="rounded-2xl border border-white/10 bg-surface-container-low p-5 sm:p-7">
                <div class="flex flex-wrap items-start justify-between gap-5"><div><p class="admin-eyebrow">AI score</p><p class="mt-2 text-5xl font-semibold tracking-tight text-secondary">{{ $submission->ai_score }}<span class="text-2xl text-on-surface-variant"> / 100</span></p></div><span class="admin-badge {{ $submission->ai_score >= 80 ? 'admin-badge--accent' : '' }}">{{ $submission->status === 'completed' ? 'Challenge review complete' : ($peerAppointment?->status === 'booked' ? 'Challenge review booked' : ($submission->ai_score >= 80 ? 'AI pass' : 'AI review complete')) }}</span></div>
                <p class="mt-5 leading-7 text-on-surface-variant">{{ $submission->ai_description }}</p>
                <p class="mt-4 text-xs text-outline">Reviewed {{ $submission->ai_evaluated_at?->format('M j, Y H:i') }} · Static source review by the configured Ollama model.</p>
                @if ($submission->ai_xp_awarded_at)<p class="mt-2 text-sm font-medium text-secondary">+10 XP for passing this task’s AI review.</p>@endif
            </section>

            <div class="grid gap-5 lg:grid-cols-2">
                <section class="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-6" aria-labelledby="strengths-heading"><div class="flex items-center gap-2"><span class="material-symbols-outlined text-secondary" aria-hidden="true">check_circle</span><h2 id="strengths-heading" class="text-lg font-semibold">Strengths</h2></div><ul class="mt-4 space-y-3">@foreach ($submission->ai_strengths ?? [] as $strength)<li class="flex items-start gap-3 text-sm leading-6 text-on-surface-variant"><span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-secondary"></span><span>{{ $strength }}</span></li>@endforeach</ul></section>
                <section class="rounded-2xl border border-tertiary/15 bg-surface-container-low p-5 sm:p-6" aria-labelledby="weaknesses-heading"><div class="flex items-center gap-2"><span class="material-symbols-outlined text-tertiary" aria-hidden="true">lightbulb</span><h2 id="weaknesses-heading" class="text-lg font-semibold">Areas to improve</h2></div><ul class="mt-4 space-y-3">@foreach ($submission->ai_weaknesses ?? [] as $weakness)<li class="flex items-start gap-3 text-sm leading-6 text-on-surface-variant"><span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-tertiary"></span><span>{{ $weakness }}</span></li>@endforeach</ul></section>
            </div>

            @if ($peerAppointment?->status === 'booked')
                <section class="rounded-xl border border-secondary/20 bg-secondary/10 p-5"><h2 class="font-semibold">Challenge-wide human evaluation booked</h2><p class="mt-2 text-sm text-on-surface-variant">{{ $peerAppointment->start_date->timezone(config('app.timezone'))->format('D, M j, Y · H:i') }}–{{ $peerAppointment->end_date->timezone(config('app.timezone'))->format('H:i') }} with {{ $peerAppointment->evaluator?->name ?? 'a colleague' }}.</p></section>
            @endif

            @php($completedHumanReviews = $challengeAppointments->where('status', 'completed'))
            @php($passedHumanReviews = $completedHumanReviews->filter(fn ($review) => (int) $review->human_score >= 80)->count())
            @if ($completedHumanReviews->isNotEmpty())
                <section class="space-y-4 rounded-xl border border-white/10 bg-surface-container-low p-5"><div><h2 class="text-lg font-semibold">Challenge-wide human evaluations</h2><p class="mt-1 text-sm text-on-surface-variant">{{ min($passedHumanReviews, 3) }} of 3 passing reviews required to publish. The third pass awards 5 coins.</p></div>
                    @foreach ($completedHumanReviews as $review)
                        <article class="rounded-xl bg-surface-container-lowest/70 p-4"><div class="flex flex-wrap items-center justify-between gap-3"><p class="font-semibold">Review by {{ $review->evaluator?->name ?? 'a colleague' }}</p><span class="admin-badge {{ $review->human_score >= 80 ? 'admin-badge--accent' : '' }}">{{ $review->human_score }}/100 · {{ $review->human_score >= 80 ? 'Passed' : 'Not passed' }}</span></div><p class="mt-3 whitespace-pre-line text-sm leading-6 text-on-surface-variant">{{ $review->feedback }}</p><ul class="mt-3 grid gap-1 text-xs text-on-surface-variant sm:grid-cols-2">@foreach ($humanCriteria as $index => $criterion)<li>{{ ! empty($review->human_criteria[$index]) ? '✓' : '○' }} {{ $criterion }}</li>@endforeach</ul></article>
                    @endforeach
                    @if ($passedHumanReviews >= 3)<p class="text-sm font-medium text-secondary">You passed three human evaluations and earned 5 coins.</p>@endif
                </section>
            @endif
        @endif
    @endif
</div>
@endsection

@push('scripts')
@if (! isset($submission) && auth()->check() && auth()->user()->role === 'user')
<script>
(() => {
    const form = document.getElementById('coach-form');
    const messages = document.getElementById('coach-messages');
    const input = document.getElementById('coach-message');
    const send = document.getElementById('coach-send');
    const status = document.getElementById('coach-status');
    if (!form || !messages || !input) return;

    const history = [];
    function appendMessage(role, content) {
        const article = document.createElement('article');
        const coach = role === 'assistant';
        article.className = `max-w-[90%] rounded-2xl p-4 sm:max-w-[80%] ${coach ? 'self-start rounded-tl-sm border border-secondary/15 bg-surface-container-high' : 'self-end rounded-tr-sm bg-primary-container text-on-primary-container'}`;
        const label = document.createElement('p');
        label.className = 'text-xs font-semibold uppercase tracking-wide';
        label.textContent = coach ? 'Smart Coach' : 'You';
        const body = document.createElement('p');
        body.className = 'mt-2 whitespace-pre-wrap break-words text-sm leading-6';
        body.textContent = content;
        article.append(label, body);
        messages.append(article);
        messages.scrollTop = messages.scrollHeight;
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const message = input.value.trim();
        if (!message) return;
        appendMessage('user', message);
        input.value = '';
        input.disabled = true;
        send.disabled = true;
        status.textContent = 'Ollama is thinking…';

        try {
            const response = await fetch(form.action, {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': form.querySelector('[name="_token"]').value,
                },
                body: JSON.stringify({ message, history: history.slice(-12) }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'The coach could not answer. Please try again.');
            appendMessage('assistant', data.reply);
            history.push({ role: 'user', content: message }, { role: 'assistant', content: data.reply });
            history.splice(0, Math.max(0, history.length - 12));
            status.textContent = 'Replies use your local Ollama model.';
        } catch (error) {
            status.textContent = error.message || 'The coach is unavailable right now.';
            appendMessage('assistant', status.textContent);
        } finally {
            input.disabled = false;
            send.disabled = false;
            input.focus();
        }
    });
})();
</script>
@endif
@endpush
