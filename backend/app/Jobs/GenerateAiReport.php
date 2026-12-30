<?php

namespace App\Jobs;

use App\Enums\AiReportStatus;
use App\Models\AiReport;
use App\Models\User;
use App\Notifications\SystemNotification;
use App\Services\AiClient;
use App\Services\ConsultationInsights;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Throwable;

/**
 * Starts the LangGraph report run. It stops at "awaiting review" until an administrator decides.
 */
class GenerateAiReport implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 120;

    /** @var list<int> */
    public array $backoff = [15, 60];

    public function __construct(public AiReport $report)
    {
        $this->onQueue('ai');
        $this->afterCommit();
    }

    public function handle(AiClient $ai, ConsultationInsights $insights): void
    {
        $consultation = $this->report->consultation()->firstOrFail();
        $comments = $insights->comments($consultation);
        $run = $ai->startReport($consultation->title, $comments);

        $this->report->update([
            'run_id' => $run['run_id'],
            'status' => AiReportStatus::AwaitingReview,
            'generated_by' => $run['draft']['generated_by'],
            'comment_count' => count($comments),
            'content' => $run['draft'],
            'insights' => $run['insights'],
        ]);

        User::query()->find($this->report->created_by)?->notify(new SystemNotification(
            'ai_analysis_completed', 'Report draft ready for review', "The draft for “{$consultation->title}” is waiting for your decision.", "/admin/consultations/{$consultation->id}/insights",
        ));
    }

    public function failed(?Throwable $e): void
    {
        $this->report->update(['status' => AiReportStatus::Failed]);
    }
}
