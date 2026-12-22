<?php

namespace Database\Factories;

use App\Enums\ConsultationStatus;
use App\Enums\ConsultationVisibility;
use App\Models\Consultation;
use App\Models\ConsultationCategory;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Consultation>
 */
class ConsultationFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = rtrim(fake()->sentence(5), '.');

        return [
            'title' => $title,
            'slug' => Str::slug($title).'-'.Str::lower(Str::random(6)),
            'description' => fake()->paragraphs(2, true),
            'objectives' => fake()->sentence(12),
            'consultation_category_id' => ConsultationCategory::factory(),
            'created_by' => User::factory()->admin(),
            'start_date' => now()->subDays(7),
            'end_date' => now()->addDays(30),
            'status' => ConsultationStatus::Published,
            'visibility' => ConsultationVisibility::Public,
        ];
    }

    public function draft(): static
    {
        return $this->state(['status' => ConsultationStatus::Draft]);
    }

    public function closed(): static
    {
        return $this->state([
            'status' => ConsultationStatus::Closed,
            'start_date' => now()->subDays(60),
            'end_date' => now()->subDays(5),
        ]);
    }
}
