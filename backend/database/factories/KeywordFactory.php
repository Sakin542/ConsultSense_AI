<?php

namespace Database\Factories;

use App\Enums\ContentSource;
use App\Models\Keyword;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Keyword>
 */
class KeywordFactory extends Factory
{
    /**
     * normalized_keyword is filled in by the model on save.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'keyword' => fake()->unique()->word(),
            'language' => 'en',
            'source' => ContentSource::Ai,
        ];
    }
}
