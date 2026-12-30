<?php

namespace App\Services;

use App\Exceptions\AiServiceException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

/**
 * HTTP client for the Python AI service. Every failure becomes an AiServiceException.
 */
class AiClient
{
    /**
     * @param  list<array{id: int, text: string}>  $recent
     * @return array<string, mixed>
     */
    public function analyze(string $text, string $context = '', array $recent = [], bool $useLlm = true): array
    {
        return $this->post('comments/analyze', ['text' => $text, 'context' => $context, 'recent' => $recent, 'use_llm' => $useLlm]);
    }

    /**
     * @param  list<array<string, mixed>>  $comments
     * @return array<string, mixed>
     */
    public function insights(string $title, array $comments): array
    {
        return $this->post('consultations/insights', ['title' => $title, 'comments' => $comments]);
    }

    /**
     * @param  list<array<string, mixed>>  $comments
     * @return array<string, mixed>
     */
    public function startReport(string $title, array $comments): array
    {
        return $this->post('reports', ['title' => $title, 'comments' => $comments]);
    }

    /**
     * @param  array<string, string|null>  $edits
     * @return array<string, mixed>
     */
    public function reviewReport(string $runId, bool $approved, array $edits = []): array
    {
        return $this->post("reports/{$runId}/review", ['approved' => $approved, ...$edits]);
    }

    /**
     * @param  list<array<string, mixed>>  $comments
     * @return array<string, mixed>
     */
    public function ask(string $title, string $question, array $comments): array
    {
        return $this->post('assistant', ['title' => $title, 'question' => $question, 'comments' => $comments]);
    }

    /**
     * @return array<string, mixed>
     */
    public function draftReply(string $comment, string $consultation): array
    {
        return $this->post('replies/draft', ['comment' => $comment, 'consultation' => $consultation]);
    }

    /**
     * @return array<string, mixed>
     */
    public function plainLanguage(string $title, string $text): array
    {
        return $this->post('policy/plain-language', ['title' => $title, 'text' => $text]);
    }

    /**
     * @return array<string, mixed>
     */
    public function translate(string $text, string $target): array
    {
        return $this->post('translate', ['text' => $text, 'target' => $target]);
    }

    /**
     * @return array<string, mixed>
     */
    public function models(): array
    {
        return $this->send('get', 'v1/models');
    }

    /**
     * @param  list<array{text: string, label: string}>  $corrections
     * @return array<string, mixed>
     */
    public function retrain(array $corrections): array
    {
        return $this->post('models/retrain', ['corrections' => $corrections]);
    }

    /**
     * @return array<string, mixed>
     */
    public function health(): array
    {
        return $this->send('get', 'health', timeout: 2);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function post(string $path, array $payload): array
    {
        return $this->send('post', "v1/{$path}", $payload);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function send(string $method, string $path, array $payload = [], ?int $timeout = null): array
    {
        try {
            $response = Http::baseUrl((string) config('services.ai.url'))
                ->withToken((string) config('services.ai.token'))
                ->acceptJson()
                ->connectTimeout(2)
                ->timeout($timeout ?? config('services.ai.timeout'))
                ->{$method}($path, $payload);
        } catch (ConnectionException) {
            throw new AiServiceException('The AI service is not available right now. Please try again later.');
        }

        if ($response->json('code') === 'llm_unavailable') {
            throw new AiServiceException('This tool needs a language model, and none is available.', retryable: false, reason: 'llm_unavailable');
        }

        if ($response->failed()) {
            throw new AiServiceException(
                'The AI service could not process this request.',
                retryable: $response->serverError() || $response->tooManyRequests(),
                reason: 'ai_error_'.$response->status(),
            );
        }

        return $response->json();
    }
}
