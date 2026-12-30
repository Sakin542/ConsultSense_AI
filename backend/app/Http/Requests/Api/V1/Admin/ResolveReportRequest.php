<?php

namespace App\Http\Requests\Api\V1\Admin;

use App\Enums\ReportStatus;
use App\Http\Requests\Api\ApiFormRequest;
use Illuminate\Validation\Rule;

class ResolveReportRequest extends ApiFormRequest
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in([ReportStatus::UnderReview->value, ReportStatus::Resolved->value, ReportStatus::Dismissed->value])],
            'note' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
