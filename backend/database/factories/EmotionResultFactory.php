<?php

namespace Database\Factories;

use App\Enums\EmotionLabel;
use App\Models\Comment;
use App\Models\EmotionResult;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<EmotionResult>
 */
class EmotionResultFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'comment_id' => Comment::factory(),
            'ai_analysis_id' => null,
            'emotion_label' => fake()->randomElement(EmotionLabel::cases()),
            'confidence_score' => fake()->randomFloat(4, 0.3, 0.99),
            'model_name' => 'consultsense-emotion',
            'analyzed_at' => now(),
        ];
    }
}
