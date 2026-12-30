<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Enums\ConsultationVisibility;
use App\Enums\QuestionType;
use App\Http\Requests\Api\ApiFormRequest;
use Illuminate\Validation\Rule;

class SaveConsultationRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $required = $this->isMethod('POST') ? 'required' : 'filled';

        return [
            'title' => [$required, 'string', 'min:5', 'max:255'],
            'summary' => ['nullable', 'string', 'max:1000'],
            'description' => [$required, 'string', 'min:20', 'max:20000'],
            'objectives' => ['nullable', 'string', 'max:5000'],
            'policy_text' => ['nullable', 'string', 'max:100000'],
            'organization' => ['nullable', 'string', 'max:150'],
            'image' => ['nullable', 'string', 'max:500', 'regex:#^(/images/|https://)#'],
            'category_id' => [$required, 'integer', Rule::exists('consultation_categories', 'id')],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'visibility' => ['sometimes', Rule::enum(ConsultationVisibility::class)],
            'questions' => ['sometimes', 'array', 'max:50'],
            'questions.*.id' => ['nullable', 'integer'],
            'questions.*.question_text' => ['required', 'string', 'max:1000'],
            'questions.*.question_type' => ['sometimes', Rule::enum(QuestionType::class)],
            'questions.*.options' => ['nullable', 'array', 'max:20', 'required_if:questions.*.question_type,single_choice,multiple_choice'],
            'questions.*.options.*' => ['string', 'max:255'],
            'questions.*.is_required' => ['sometimes', 'boolean'],
        ];
    }
}
