<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Enums\CommentStatus;
use App\Enums\EmotionLabel;
use App\Enums\OpinionLabel;
use App\Enums\SentimentLabel;
use App\Http\Requests\Api\ApiFormRequest;
use Illuminate\Validation\Rule;

class FilterCommentsRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'consultation_id' => ['nullable', 'integer', 'min:1'],
            'status' => ['nullable', Rule::enum(CommentStatus::class)],
            'sentiment' => ['nullable', Rule::enum(SentimentLabel::class)],
            'emotion' => ['nullable', Rule::enum(EmotionLabel::class)],
            'opinion' => ['nullable', Rule::enum(OpinionLabel::class)],
            'language' => ['nullable', Rule::in(['en', 'bn', 'mixed', 'und'])],
            'priority' => ['nullable', Rule::in(['low', 'normal', 'high', 'critical'])],
            'topic_id' => ['nullable', 'integer', 'min:1'],
            'flagged' => ['nullable', 'boolean'],
            'reported' => ['nullable', 'boolean'],
            'needs_review' => ['nullable', 'boolean'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'sort' => ['nullable', Rule::in(['newest', 'priority'])],
            'format' => ['nullable', Rule::in(['csv', 'json'])],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}
