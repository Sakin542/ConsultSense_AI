<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Enums\EmotionLabel;
use App\Enums\OpinionLabel;
use App\Enums\SentimentLabel;
use App\Http\Requests\Api\ApiFormRequest;
use Illuminate\Validation\Rule;

class ReviewPredictionRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'sentiment' => ['required', Rule::enum(SentimentLabel::class)],
            'emotion' => ['nullable', Rule::enum(EmotionLabel::class)],
            'opinion' => ['sometimes', Rule::enum(OpinionLabel::class)],
            'topic_ids' => ['sometimes', 'array', 'max:10'],
            'topic_ids.*' => ['integer', Rule::exists('topics', 'id')],
            'note' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
