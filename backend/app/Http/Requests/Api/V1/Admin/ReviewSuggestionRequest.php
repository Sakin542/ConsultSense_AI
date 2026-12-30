<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Enums\SuggestionStatus;
use App\Http\Requests\Api\ApiFormRequest;
use Illuminate\Validation\Rule;

class ReviewSuggestionRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'status' => ['required', Rule::enum(SuggestionStatus::class)],
        ];
    }
}
