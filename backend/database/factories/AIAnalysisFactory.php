<?php

namespace Database\Factories;

use App\Enums\AnalysisStatus;
use App\Enums\AnalysisType;
use App\Models\AIAnalysis;
use App\Models\Comment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AIAnalysis>
 */
class AIAnalysisFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $started = now()->subSeconds(5);

        return [
            'comment_id' => Comment::factory(),
            'analysis_type' => AnalysisType::FullAnalysis,
            'status' => AnalysisStatus::Completed,
            'model_name' => 'consultsense-nlp',
            'model_version' => '1.0.0',
            'language' => 'en',
            'input_hash' => hash('sha256', fake()->uuid()),
            'request_metadata' => ['queue' => 'ai', 'attempt' => 1],
            'result_metadata' => ['tokens' => fake()->numberBetween(20, 400)],
            'error_message' => null,
            'started_at' => $started,
            'completed_at' => $started->copy()->addMilliseconds(850),
            'processing_time_ms' => 850,
        ];
    }

    public function pending(): static
    {
        return $this->state([
            'status' => AnalysisStatus::Pending,
            'started_at' => null,
            'completed_at' => null,
            'processing_time_ms' => null,
            'result_metadata' => null,
        ]);
    }

    public function failed(string $error = 'AI service timed out.'): static
    {
        return $this->state([
            'status' => AnalysisStatus::Failed,
            'completed_at' => null,
            'processing_time_ms' => null,
            'result_metadata' => null,
            'error_message' => $error,
        ]);
    }
}
