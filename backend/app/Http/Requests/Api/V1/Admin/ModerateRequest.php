<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Enums\ModerationAction;
use App\Http\Requests\Api\ApiFormRequest;
use Illuminate\Validation\Rule;

class ModerateRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'action' => ['required', Rule::enum(ModerationAction::class)],
            'reason' => ['nullable', 'string', 'max:1000', 'required_if:action,reject,hide,flag'],
        ];
    }
}
