<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Http\Requests\Api\ApiFormRequest;
use Illuminate\Validation\Rule;

class AnalyticsRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'consultation_id' => ['nullable', 'integer', 'min:1'],
            'category_id' => ['nullable', 'integer', 'min:1'],
            'topic' => ['nullable', 'integer', 'min:1'],
            'language' => ['nullable', Rule::in(['en', 'bn', 'mixed', 'und'])],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
            'period' => ['nullable', Rule::in(['day', 'week', 'month'])],
            'ids' => ['sometimes', 'array', 'min:2', 'max:5'],
            'ids.*' => ['integer', 'distinct'],
        ];
    }
}
