@extends('layouts.app')

@section('title', 'Peer evaluations')

@section('content')
<div class="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
    <header>
        <p class="admin-eyebrow">Learn together</p>
        <h1 class="mt-2 text-3xl font-semibold tracking-tight">Peer evaluations</h1>
        <p class="mt-2 max-w-2xl text-on-surface-variant">Book one human review for every task in a completed challenge, or offer a time to review another learner’s work.</p>
        <p class="mt-3 text-sm text-on-surface-variant">Available evaluation points: <strong class="text-on-surface">{{ $member->available_evaluation_points }}</strong>@if ($member->reserved_evaluation_points > 0) · {{ $member->reserved_evaluation_points }} point(s) held for booked reviews @endif. Booking costs 1 point. The challenge owner needs 3 passing human reviews (80/100 or higher) to publish; the third pass awards 5 coins.</p>
    </header>

    @if (session('success'))<p role="status" class="rounded-xl border border-secondary/20 bg-secondary/10 px-4 py-3 text-sm text-secondary">{{ session('success') }}</p>@endif
    @if ($errors->any())<div role="alert" class="rounded-xl border border-error/25 bg-error-container/20 px-4 py-3 text-sm text-error"><ul class="list-inside list-disc">@foreach ($errors->all() as $error)<li>{{ $error }}</li>@endforeach</ul></div>@endif

    <section class="grid gap-6 lg:grid-cols-[.85fr_1.15fr]">
        <div class="space-y-4 rounded-2xl border border-white/10 bg-surface-container-low p-5 sm:p-6">
            <div><p class="admin-eyebrow">Offer your time</p><h2 class="mt-1 text-xl font-semibold">Open an evaluation slot</h2><p class="mt-2 text-sm leading-6 text-on-surface-variant">Choose a time in the next 5 days. Each slot can host multiple 15-minute reviews, up to 2 hours total.</p></div>
            <form method="post" action="{{ route('peer-evaluations.slots.store') }}" class="grid gap-3">
                @csrf
                <label class="admin-form-field"><span class="admin-form-label">Start</span><input class="form-control" type="datetime-local" name="start_date" min="{{ now()->format('Y-m-d\TH:i') }}" max="{{ now()->addDays(5)->format('Y-m-d\TH:i') }}" value="{{ old('start_date') }}" required></label>
                <label class="admin-form-field"><span class="admin-form-label">End</span><input class="form-control" type="datetime-local" name="end_date" min="{{ now()->format('Y-m-d\TH:i') }}" max="{{ now()->addDays(5)->format('Y-m-d\TH:i') }}" value="{{ old('end_date') }}" required></label>
                <p class="form-help">Times use {{ config('app.timezone') }}. Slots must last 15 minutes to 2 hours in 15-minute increments.</p>
                <button class="admin-button admin-button--primary justify-self-start" type="submit"><span class="material-symbols-outlined text-lg" aria-hidden="true">event_available</span>Open slot</button>
            </form>
        </div>

        <div class="space-y-4 rounded-2xl border border-white/10 bg-surface-container-low p-5 sm:p-6">
            <div><p class="admin-eyebrow">Your availability</p><h2 class="mt-1 text-xl font-semibold">Open slots</h2></div>
            <div class="space-y-3">
                @forelse ($mySlots as $slot)
                    <article class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-container-lowest/70 p-4"><div><p class="font-medium">{{ $slot->start_date->timezone(config('app.timezone'))->format('D, M j, Y') }}</p><p class="mt-1 text-sm text-on-surface-variant">{{ $slot->start_date->timezone(config('app.timezone'))->format('H:i') }}–{{ $slot->end_date->timezone(config('app.timezone'))->format('H:i') }}</p></div><form method="post" action="{{ route('peer-evaluations.slots.destroy', $slot) }}" onsubmit="return confirm('Remove this open slot?')">@csrf @method('DELETE')<button class="admin-button admin-button--danger admin-button--small" type="submit">Remove slot</button></form></article>
                @empty
                    <p class="rounded-xl bg-surface-container-lowest/70 p-4 text-sm text-on-surface-variant">You do not have any future slots open. Add one above to offer peer reviews.</p>
                @endforelse
            </div>
        </div>
    </section>

    <section class="space-y-4" aria-labelledby="available-slots-heading">
        <div><p class="admin-eyebrow">Book a colleague</p><h2 id="available-slots-heading" class="text-2xl font-semibold">Available evaluation slots</h2><p class="mt-1 text-sm text-on-surface-variant">Complete every task and its AI review first. Each booking is 15 minutes and reviews all task files in one session.</p></div>
        @if ($eligibleChallenges->isEmpty())
            <div class="rounded-xl border border-dashed border-outline-variant/50 bg-surface-container-low/60 p-5 text-sm text-on-surface-variant">Finish every task in a challenge and wait for the AI review of each task to unlock a challenge-wide human evaluation.</div>
        @elseif ($member->available_evaluation_points < 1)
            <div class="rounded-xl border border-dashed border-outline-variant/50 bg-surface-container-low/60 p-5 text-sm text-on-surface-variant">You need 1 available evaluation point to book. You start with 5 points and can earn points by evaluating other learners.</div>
        @endif
        <div class="grid gap-4 md:grid-cols-2">
            @forelse ($openSlots as $slot)
                <article class="space-y-4 rounded-xl border border-white/10 bg-surface-container-low p-5">
                    <div class="flex items-start justify-between gap-3"><div><p class="font-semibold">{{ $slot->evaluator->name }}</p><p class="mt-1 text-sm text-on-surface-variant">{{ $slot->start_date->timezone(config('app.timezone'))->format('D, M j, Y') }}</p><p class="text-sm text-on-surface-variant">{{ $slot->start_date->timezone(config('app.timezone'))->format('H:i') }}–{{ $slot->end_date->timezone(config('app.timezone'))->format('H:i') }}</p></div><span class="admin-badge admin-badge--accent">{{ $slot->available_start_times->count() }} times open</span></div>
                    @if ($eligibleChallenges->isNotEmpty() && $member->available_evaluation_points > 0)
                        <form method="post" action="{{ route('peer-evaluations.book', $slot) }}" class="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">@csrf<label class="admin-form-field"><span class="admin-form-label">Challenge</span><select class="form-control" name="challenge_id" required>@foreach ($eligibleChallenges as $challenge)<option value="{{ $challenge->id }}">{{ $challenge->title }} · {{ $challenge->tasks->count() }} tasks</option>@endforeach</select></label><label class="admin-form-field"><span class="admin-form-label">15-minute time</span><select class="form-control" name="appointment_start" required>@foreach ($slot->available_start_times as $startTime)<option value="{{ $startTime->format('Y-m-d\TH:i') }}">{{ $startTime->timezone(config('app.timezone'))->format('H:i') }}</option>@endforeach</select></label><button class="admin-button admin-button--primary" type="submit">Book · 1 point</button></form>
                    @endif
                </article>
            @empty
                <p class="rounded-xl border border-dashed border-outline-variant/50 p-5 text-sm text-on-surface-variant md:col-span-2">No colleagues have open evaluation slots at the moment. Check back later or open a slot to help another learner.</p>
            @endforelse
        </div>
    </section>

    <section class="space-y-4" aria-labelledby="reviews-to-complete-heading">
        <div><p class="admin-eyebrow">Your review queue</p><h2 id="reviews-to-complete-heading" class="text-2xl font-semibold">Evaluations to complete</h2><p class="mt-1 text-sm text-on-surface-variant">The review sheet opens when the appointment starts. Mark each of the 10 criteria as done or not done; each “done” is worth 10 points.</p></div>
        <div class="space-y-5">
            @forelse ($appointmentsToEvaluate as $appointment)
                <article class="space-y-4 rounded-2xl border border-white/10 bg-surface-container-low p-5 sm:p-6">
                    <div class="flex flex-wrap items-start justify-between gap-3"><div><h3 class="font-semibold">{{ $appointment->challenge?->title ?? $appointment->submission?->challenge?->title ?? 'Challenge evaluation' }}</h3><p class="mt-1 text-sm text-on-surface-variant">{{ $appointment->user->name }} · {{ $appointment->start_date->timezone(config('app.timezone'))->format('D, M j · H:i') }}–{{ $appointment->end_date->timezone(config('app.timezone'))->format('H:i') }}</p></div><span class="admin-badge">Booked</span></div>

                    @if ($appointment->canOpenEvaluationSheetAt(now()))
                        <div class="space-y-3" aria-label="Challenge submissions to evaluate">
                            @foreach ($appointment->review_submissions as $submission)
                                <details class="rounded-xl bg-surface-container-lowest/75"><summary class="cursor-pointer px-4 py-3 text-sm font-medium">Task: {{ $submission->task?->description ?? $submission->submission_file_name ?? 'Submission' }} · {{ $submission->submission_file_name ?? 'Source file' }}</summary><div class="space-y-3 border-t border-white/5 p-4"><p class="text-xs font-medium text-secondary">AI score: {{ $submission->ai_score ?? '—' }}/100</p>@if ($submission->ai_description)<p class="text-sm leading-6 text-on-surface-variant">{{ $submission->ai_description }}</p>@endif<pre class="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-surface-container-low p-3 text-xs leading-5 text-on-surface-variant"><code>{{ $submission->submission_file_content }}</code></pre></div></details>
                            @endforeach
                        </div>
                        <form method="post" action="{{ route('peer-evaluations.appointments.complete', $appointment) }}" class="space-y-4 rounded-xl border border-white/5 bg-surface-container-lowest/50 p-4">@csrf
                            <fieldset><legend class="mb-3 font-semibold">Evaluation checklist · 10 points each</legend><div class="grid gap-2 sm:grid-cols-2">
                                @foreach ($humanCriteria as $index => $criterion)
                                    <label class="flex cursor-pointer items-start gap-3 rounded-lg border border-white/10 bg-surface-container-low p-3 text-sm"><input class="mt-1 h-4 w-4 accent-sky-400" type="checkbox" name="criteria[{{ $index }}]" value="1"><span>{{ $criterion }} <span class="block text-xs text-on-surface-variant">10 points</span></span></label>
                                @endforeach
                            </div></fieldset>
                            <label class="admin-form-field"><span class="admin-form-label">Feedback for all tasks</span><textarea class="form-control" name="feedback" rows="3" maxlength="5000" required placeholder="Share concrete strengths and next steps across the challenge"></textarea></label>
                            <div class="flex flex-wrap items-center justify-between gap-3"><p class="text-sm text-on-surface-variant">Final score is calculated out of 100 from the checklist.</p><button class="admin-button admin-button--primary" type="submit">Save review</button></div>
                        </form>
                    @else
                        <p class="rounded-xl bg-surface-container-lowest/70 p-4 text-sm text-on-surface-variant">The evaluation sheet opens at the appointment start time.</p>
                    @endif

                    @if ($appointment->canBeCancelledAt(now()))
                        <form method="post" action="{{ route('peer-evaluations.appointments.cancel', $appointment) }}" onsubmit="return confirm('Cancel this appointment?')">@csrf<button class="admin-button admin-button--danger admin-button--small" type="submit">Cancel appointment</button></form>
                    @else
                        <p class="text-xs text-on-surface-variant">Cancellation is available until 15 minutes before the appointment, then again 15 minutes after it starts.</p>
                    @endif
                </article>
            @empty
                <p class="rounded-xl border border-dashed border-outline-variant/50 p-5 text-sm text-on-surface-variant">You do not have any peer reviews to complete.</p>
            @endforelse
        </div>
    </section>

    <section class="space-y-4" aria-labelledby="my-appointments-heading">
        <div><p class="admin-eyebrow">Your sessions</p><h2 id="my-appointments-heading" class="text-2xl font-semibold">Appointments I booked</h2></div>
        <div class="grid gap-3 md:grid-cols-2">
            @forelse ($myAppointments as $appointment)
                <article class="rounded-xl border border-white/10 bg-surface-container-low p-5"><div class="flex items-start justify-between gap-3"><div><h3 class="font-semibold">{{ $appointment->challenge?->title ?? $appointment->submission?->challenge?->title ?? 'Human evaluation' }}</h3><p class="mt-1 text-sm text-on-surface-variant">With {{ $appointment->evaluator?->name ?? 'colleague' }}</p><p class="mt-2 text-sm text-on-surface-variant">{{ $appointment->start_date->timezone(config('app.timezone'))->format('D, M j, Y · H:i') }}–{{ $appointment->end_date->timezone(config('app.timezone'))->format('H:i') }}</p></div><span class="admin-badge {{ $appointment->status === 'completed' ? 'admin-badge--accent' : '' }}">{{ ucfirst($appointment->status) }}</span></div>
                    @if ($appointment->human_score !== null)<p class="mt-3 text-sm text-secondary">Challenge score: {{ $appointment->human_score }}/100 · {{ $appointment->human_score >= 80 ? 'Passed' : 'Not passed' }}</p><p class="mt-2 whitespace-pre-line text-sm leading-6 text-on-surface-variant">{{ $appointment->feedback }}</p><p class="mt-2 text-xs text-on-surface-variant">{{ collect($appointment->human_criteria ?? [])->filter()->count() }} of 10 checklist items marked done.</p>@endif
                    @if ($appointment->status === 'cancelled' && (int) $appointment->cancelled_by_id === (int) $member->id)<p class="mt-3 text-sm text-on-surface-variant">You cancelled this appointment. The booking point was not returned.</p>@elseif ($appointment->status === 'cancelled' && (int) $appointment->cancelled_by_id === (int) $appointment->evaluator_id)<p class="mt-3 text-sm text-on-surface-variant">The evaluator cancelled this appointment, so your booking point was returned.</p>@endif
                    @if ($appointment->status === 'booked' && $appointment->canBeCancelledAt(now()))<form class="mt-4" method="post" action="{{ route('peer-evaluations.appointments.cancel', $appointment) }}" onsubmit="return confirm('Cancel this appointment?')">@csrf<button class="admin-button admin-button--danger admin-button--small" type="submit">Cancel appointment</button></form>@elseif ($appointment->status === 'booked')<p class="mt-4 text-xs text-on-surface-variant">Cancellation is available until 15 minutes before the appointment, then again 15 minutes after it starts.</p>@endif
                </article>
            @empty
                <p class="rounded-xl border border-dashed border-outline-variant/50 p-5 text-sm text-on-surface-variant md:col-span-2">You have not booked a human evaluation yet.</p>
            @endforelse
        </div>
    </section>
</div>
@endsection
