<?php

namespace App\Http\Requests\Api\V1;

use App\Http\Requests\Api\ApiFormRequest;

class StoreCommentRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'consultation_id' => ['required', 'integer', 'min:1'],
            'text' => ['required', 'string', 'min:5', 'max:5000'],
            'anonymous' => ['sometimes', 'boolean'],
            // Agreement to publication and AI analysis.
            'consent' => ['accepted'],
        ];
    }
}
