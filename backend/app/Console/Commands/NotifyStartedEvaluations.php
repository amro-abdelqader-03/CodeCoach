<?php

namespace App\Console\Commands;

use App\Services\PeerEvaluationNotificationService;
use Illuminate\Console\Command;

class NotifyStartedEvaluations extends Command
{
    protected $signature = 'evaluations:notify-started';

    protected $description = 'Notify the participants when a booked evaluation begins';

    public function handle(PeerEvaluationNotificationService $notifications): int
    {
        $count = $notifications->notifyStarted();
        $this->info("Notified participants for {$count} evaluation(s).");
        return self::SUCCESS;
    }
}
