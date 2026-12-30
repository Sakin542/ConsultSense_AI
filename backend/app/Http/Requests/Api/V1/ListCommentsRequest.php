<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\SentimentLabel;
use App\Http\Requests\Api\ApiFormRequest;
use Illuminate\Validation\Rule;

class ListCommentsRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'consultation_id' => ['required', 'integer', 'min:1'],
            'sentiment' => ['nullable', Rule::enum(SentimentLabel::class)],
            'search' => ['nullable', 'string', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}
