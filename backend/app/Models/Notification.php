<?php

namespace App\Models;

use Database\Factories\NotificationFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Notifications\DatabaseNotification;

/**
 * Laravel's database notification, extended for ConsultSense. Rows are created
 * by $user->notify() with the "database" channel; the notification's
 * toArray() should return at least "title" and "message".
 *
 * Inherited: data (array), read_at, markAsRead(), markAsUnread(), read(),
 * unread(), and the read() / unread() query scopes.
 *
 * @property-read string|null $title
 * @property-read string|null $message
 */
class Notification extends DatabaseNotification
{
    /** @use HasFactory<NotificationFactory> */
    use HasFactory;

    /**
     * The user who receives the notification (notifiable is always a User).
     */
    public function user(): MorphTo
    {
        return $this->morphTo('notifiable');
    }

    public function getTitleAttribute(): ?string
    {
        return $this->data['title'] ?? null;
    }

    public function getMessageAttribute(): ?string
    {
        return $this->data['message'] ?? null;
    }
}
