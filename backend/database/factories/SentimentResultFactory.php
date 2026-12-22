<?php

namespace Database\Factories;

use App\Enums\SentimentLabel;
use App\Models\Comment;
use App\Models\SentimentResult;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SentimentResult>
 */
class SentimentResultFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'comment_id' => Comment::factory(),
            'ai_analysis_id' => null,
            'sentiment_label' => fake()->randomElement(SentimentLabel::cases()),
            'confidence_score' => fake()->randomFloat(4, 0.5, 0.99),
            'model_name' => 'consultsense-sentiment',
            'analyzed_at' => now(),
        ];
    }
}
