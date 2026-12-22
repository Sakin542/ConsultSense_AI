<?php

namespace Tests\Fixtures;

use Illuminate\Notifications\Notification;

/**
 * Minimal database-channel notification used to test the notifications table.
 */
class TestDatabaseNotification extends Notification
{
    public function __construct(private readonly string $title, private readonly string $message) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array{title: string, message: string}
     */
    public function toArray(object $notifiable): array
    {
        return ['title' => $this->title, 'message' => $this->message];
    }
}
