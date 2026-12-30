<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Http\Requests\Api\ApiFormRequest;

class ReviewAiReportRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'approved' => ['required', 'boolean'],
            'executive_summary' => ['nullable', 'string', 'max:10000'],
            'public_opinion' => ['nullable', 'string', 'max:10000'],
        ];
    }
}
