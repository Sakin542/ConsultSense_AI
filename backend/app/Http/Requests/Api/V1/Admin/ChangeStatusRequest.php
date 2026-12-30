<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Enums\ConsultationStatus;
use App\Http\Requests\Api\ApiFormRequest;
use Illuminate\Validation\Rule;

class ChangeStatusRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'status' => ['required', Rule::enum(ConsultationStatus::class)],
        ];
    }
}
