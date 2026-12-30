<?php

namespace App\Jobs;

use App\Exceptions\AiServiceException;
use App\Models\Comment;
use App\Services\CommentAnalyzer;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class AnalyzeComment implements ShouldQueue
{
    use Queueable;

    public int $tries = 4;

    public int $timeout = 120;

    /** @var list<int> */
    public array $backoff = [10, 60, 300];

    public bool $deleteWhenMissingModels = true;

    public function __construct(public Comment $comment, public bool $force = false)
    {
        $this->onQueue('ai');
        $this->afterCommit();
    }

    public function handle(CommentAnalyzer $analyzer): void
    {
        try {
            $analyzer->analyze($this->comment, $this->force);
        } catch (AiServiceException $e) {
            if (! $e->retryable) {
                $this->fail($e);

                return;
            }

            throw $e;
        }
    }
}
