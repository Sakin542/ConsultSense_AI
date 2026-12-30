<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Http\Requests\Api\ApiFormRequest;
use Illuminate\Validation\Rule;

class SaveOutcomeRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'summary' => ['required', 'string', 'min:10', 'max:10000'],
            'changes' => ['present', 'array', 'max:100'],
            'changes.*.issue' => ['required', 'string', 'max:500'],
            'changes.*.decision' => ['required', Rule::in(['accepted', 'partly', 'rejected'])],
            'changes.*.before' => ['nullable', 'string', 'max:2000'],
            'changes.*.after' => ['nullable', 'string', 'max:2000'],
            'changes.*.reason' => ['required', 'string', 'max:2000'],
        ];
    }
}
