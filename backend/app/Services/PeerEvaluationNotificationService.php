<?php

namespace App\Services;

use App\Models\Appointment;
use App\Notifications\SmartCoachNotification;
use Illuminate\Support\Facades\DB;

class PeerEvaluationNotificationService
{
    public function notifyStarted(): int
    {
        $ids = Appointment::query()->where('status', 'booked')
            ->whereNull('meeting_notified_at')
            ->where('start_date', '<=', now())
            ->where('end_date', '>', now())
            ->pluck('id');
        $sent = 0;

        foreach ($ids as $id) {
            $wasSent = DB::transaction(function () use ($id): bool {
                $appointment = Appointment::whereKey($id)->lockForUpdate()->first();
                if (! $appointment || $appointment->status !== 'booked' || $appointment->meeting_notified_at
                    || $appointment->start_date->isFuture() || $appointment->end_date->isPast()) {
                    return false;
                }

                $appointment->forceFill(['meeting_notified_at' => now()])->save();
                $message = 'Your scheduled human evaluation has started. Join using the meeting link in Peer evaluations.';
                $appointment->user->notify(new SmartCoachNotification('Human evaluation started', $message, 'evaluation_started', $appointment->id, 'appointment'));
                $appointment->evaluator->notify(new SmartCoachNotification('Human evaluation started', $message, 'evaluation_started', $appointment->id, 'appointment'));
                return true;
            });
            $sent += (int) $wasSent;
        }

        return $sent;
    }
}
