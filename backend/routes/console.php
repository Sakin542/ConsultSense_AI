<?php

use App\Enums\ConsultationStatus;
use App\Jobs\AnalyzeComment;
use App\Models\AuditLog;
use App\Models\Comment;
use App\Models\Consultation;
use App\Models\Notification as StoredNotification;
use App\Notifications\SystemNotification;
use App\Services\AnomalyDetector;
use App\Services\CommentExporter;
use App\Services\ConsultationLifecycle;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Storage;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('consultations:tick', function (ConsultationLifecycle $lifecycle) {
    Consultation::query()->published()->where('end_date', '<', now())->get()
        ->each(fn (Consultation $c) => $lifecycle->move($c, ConsultationStatus::Closed));

    Consultation::query()->openForFeedback()->whereBetween('end_date', [now(), now()->addDays(3)])->get()
        ->each(function (Consultation $c): void {
            // Once per consultation and end date.
            if (Cache::add("closing-soon:{$c->id}:{$c->end_date->timestamp}", true, now()->addDays(4))) {
                $notice = new SystemNotification('consultation_closing', 'Closing soon', "“{$c->title}” closes on {$c->end_date->format('j F')}.", "/consultations/{$c->id}");
                ConsultationLifecycle::audience($c)->chunkById(500, fn ($users) => Notification::send($users, $notice));
            }
        });
})->purpose('Close consultations that ended and announce the ones about to close');

Artisan::command('ai:detect-anomalies', function (AnomalyDetector $detector) {
    $this->info($detector->run().' new alerts.');
})->purpose('Compare today with the last two weeks and raise alerts');

Artisan::command('ai:analyze-missing {--all : Analyse every comment again}', function () {
    $query = Comment::query()->when(! $this->option('all'), fn ($q) => $q->whereDoesntHave('insight')->where('created_at', '<', now()->subMinutes(15)));
    $count = 0;
    foreach ($query->lazyById(200) as $comment) {
        AnalyzeComment::dispatch($comment, (bool) $this->option('all'));
        $count++;
    }
    $this->info("{$count} comments queued.");
})->purpose('Queue comments that have no AI result, for example after an outage');

Artisan::command('reports:weekly', function (CommentExporter $exporter) {
    $path = 'exports/comments-'.now()->format('Y-\WW').'.csv';
    Storage::disk('local')->makeDirectory('exports');
    $stream = fopen(Storage::disk('local')->path($path), 'w');
    $exporter->write(Comment::query()->where('submitted_at', '>=', now()->subWeek()), 'csv', $stream);
    fclose($stream);
    $this->info("Saved to {$path}.");
})->purpose('Save last week\'s comments as CSV on the private disk');

Artisan::command('privacy:prune', function () {
    $before = now()->subDays(config('consultsense.retention_days'));
    $logs = AuditLog::query()->where('created_at', '<', $before)->delete();
    $notices = StoredNotification::query()->whereNotNull('read_at')->where('created_at', '<', $before)->delete();
    $this->info("Deleted {$logs} audit log entries and {$notices} notifications.");
})->purpose('Delete data that passed the retention period');

Schedule::command('consultations:tick')->everyFifteenMinutes()->withoutOverlapping();
Schedule::command('ai:detect-anomalies')->hourly()->withoutOverlapping();
Schedule::command('ai:analyze-missing')->hourly()->withoutOverlapping();
Schedule::command('reports:weekly')->weeklyOn(1, '02:00');
Schedule::command('privacy:prune')->dailyAt('03:00');
Schedule::command('horizon:snapshot')->everyFiveMinutes();
