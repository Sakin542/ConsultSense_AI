<?php

namespace Database\Factories;

use App\Enums\QuestionType;
use App\Enums\RecordStatus;
use App\Models\Consultation;
use App\Models\ConsultationQuestion;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ConsultationQuestion>
 */
class ConsultationQuestionFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'consultation_id' => Consultation::factory(),
            'question_text' => rtrim(fake()->sentence(8), '.').'?',
            'question_type' => QuestionType::Textarea,
            'options' => null,
            'is_required' => false,
            'display_order' => 0,
            'status' => RecordStatus::Active,
        ];
    }

    /**
     * @param  list<string>  $options
     */
    public function singleChoice(array $options = ['Yes', 'No', 'Not sure']): static
    {
        return $this->state([
            'question_type' => QuestionType::SingleChoice,
            'options' => $options,
        ]);
    }
}
