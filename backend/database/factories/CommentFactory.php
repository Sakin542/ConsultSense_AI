<?php

namespace Database\Factories;

use App\Enums\CommentStatus;
use App\Models\Comment;
use App\Models\Consultation;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Comment>
 */
class CommentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'consultation_id' => Consultation::factory(),
            'user_id' => User::factory(),
            'content' => fake()->paragraph(),
            'language' => 'en',
            'status' => CommentStatus::Approved,
            'is_anonymous' => false,
            'submitted_at' => now(),
        ];
    }

    public function pending(): static
    {
        return $this->state(['status' => CommentStatus::Pending]);
    }

    public function anonymous(): static
    {
        return $this->state(['is_anonymous' => true]);
    }
}
