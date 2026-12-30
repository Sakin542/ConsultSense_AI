<?php

namespace App\Exceptions;

use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use RuntimeException;

/**
 * The AI service did not answer, or refused. The message is safe to show.
 */
class AiServiceException extends RuntimeException
{
    public function __construct(string $message, public readonly bool $retryable = true, public readonly string $reason = 'ai_unavailable')
    {
        parent::__construct($message);
    }

    public function render(): JsonResponse
    {
        return ApiResponse::error($this->getMessage(), 503, extra: ['code' => $this->reason]);
    }
}
