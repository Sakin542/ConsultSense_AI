<?php

namespace App\Services;

use App\Enums\ConsultationStatus;
use App\Enums\ConsultationVisibility;
use App\Models\Consultation;
use App\Models\User;
use App\Notifications\SystemNotification;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

class ConsultationLifecycle
{
    public function __construct(private readonly AuditLogger $audit) {}

    /**
     * @throws ValidationException when the step is not allowed yet
     */
    public function move(Consultation $consultation, ConsultationStatus $to, ?User $by = null): void
    {
        $from = $consultation->status;

        if (! in_array($to, $from->next(), true)) {
            $this->refuse("A consultation cannot go from {$from->value} to {$to->value}.");
        }

        if ($to === ConsultationStatus::Published) {
            if ($consultation->end_date === null || $consultation->end_date->isPast()) {
                $this->refuse('Set an end date in the future before you publish.');
            }
        }

        if ($to === ConsultationStatus::OutcomePublished) {
            if (! $consultation->outcome) {
                $this->refuse('Write the outcome before you publish it.');
            }
        }

        DB::transaction(function () use ($consultation, $to, $by, $from): void {
            $consultation->update(['status' => $to]);

            if ($to === ConsultationStatus::OutcomePublished) {
                $consultation->outcome->update(['published_at' => now()]);
            }

            $this->audit->log('consultation.status', $consultation, $by, null, ['status' => $from->value], ['status' => $to->value]);
        });

        $this->announce($consultation, $from, $to);
    }

    private function announce(Consultation $consultation, ConsultationStatus $from, ConsultationStatus $to): void
    {
        $url = "/consultations/{$consultation->id}";

        if ($to === ConsultationStatus::Published && $from === ConsultationStatus::Review && $consultation->visibility !== ConsultationVisibility::Private) {
            $notice = new SystemNotification('consultation_published', 'New consultation', "“{$consultation->title}” is open for comments.", $url);
            User::query()->where('status', 'active')->whereNotNull('email_verified_at')->chunkById(500, fn ($users) => Notification::send($users, $notice));
        }

        if ($to === ConsultationStatus::OutcomePublished) {
            $notice = new SystemNotification('outcome_published', 'Outcome published', "See what changed after “{$consultation->title}”.", $url);
            self::audience($consultation)->chunkById(500, fn ($users) => Notification::send($users, $notice));
        }
    }

    /**
     * People who commented on or saved the consultation.
     *
     * @return Builder<User>
     */
    public static function audience(Consultation $consultation): Builder
    {
        return User::query()->where('status', 'active')->where(fn ($q) => $q
            ->whereIn('id', $consultation->comments()->select('user_id'))
            ->orWhereHas('savedConsultations', fn ($s) => $s->whereKey($consultation->id)));
    }

    private function refuse(string $message): never
    {
        throw ValidationException::withMessages(['status' => [$message]]);
    }
}
