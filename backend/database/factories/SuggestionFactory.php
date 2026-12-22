<?php

namespace Database\Factories;

use App\Enums\SuggestionSource;
use App\Enums\SuggestionStatus;
use App\Models\Consultation;
use App\Models\Suggestion;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Suggestion>
 */
class SuggestionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'consultation_id' => Consultation::factory(),
            'comment_id' => null,
            'user_id' => User::factory(),
            'title' => rtrim(fake()->sentence(4), '.'),
            'content' => fake()->paragraph(),
            'source' => SuggestionSource::Citizen,
            'status' => SuggestionStatus::Pending,
            'confidence_score' => null,
        ];
    }

    /**
     * Detected by the AI service from comments; no citizen author.
     */
    public function aiDetected(): static
    {
        return $this->state([
            'user_id' => null,
            'source' => SuggestionSource::AiDetected,
            'confidence_score' => fake()->randomFloat(4, 0.6, 0.95),
        ]);
    }
}
