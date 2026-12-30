<?php

namespace App\Services;

use App\Models\AiAlert;
use App\Models\User;
use App\Notifications\SystemNotification;
use Illuminate\Support\Facades\Notification;

class AlertService
{
    /**
     * Stores an alert once per fingerprint and tells every administrator.
     *
     * @param  array{consultation_id?: int|null, comment_id?: int|null, type: string, severity: string, title: string, detail: string, fingerprint: string}  $alert
     */
    public function raise(array $alert): bool
    {
        if (! AiAlert::query()->firstOrCreate(['fingerprint' => $alert['fingerprint']], $alert)->wasRecentlyCreated) {
            return false;
        }

        Notification::send(User::query()->admins()->get(), new SystemNotification('ai_alert', $alert['title'], $alert['detail'], '/admin/alerts'));

        return true;
    }
}
