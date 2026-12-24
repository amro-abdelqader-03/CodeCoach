<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class SmartCoachNotification extends Notification
{
    use Queueable;

    public function __construct(
        public string $title,
        public string $message,
        public string $notificationType,
        public ?int $relatedId = null,
        public ?string $relatedType = null,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'title' => $this->title,
            'message' => $this->message,
            'notification_type' => $this->notificationType,
            'related_id' => $this->relatedId,
            'related_type' => $this->relatedType,
        ];
    }
}
