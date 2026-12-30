<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Enums\RecordStatus;
use App\Http\Requests\Api\ApiFormRequest;
use Illuminate\Validation\Rule;

class SaveCategoryRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100', Rule::unique('consultation_categories', 'name')->ignore($this->route('category'))],
            'description' => ['nullable', 'string', 'max:500'],
            'status' => ['sometimes', Rule::enum(RecordStatus::class)],
        ];
    }
}
