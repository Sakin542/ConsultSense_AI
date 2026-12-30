<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\StakeholderType;
use App\Http\Requests\Api\ApiFormRequest;
use App\Http\Requests\Api\V1\Auth\RegisterRequest;
use App\Models\User;
use Illuminate\Validation\Rule;

/**
 * Users may change only these fields on their own account. role, password
 * and verification status are rejected as unknown fields.
 */
class UpdateProfileRequest extends ApiFormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => mb_strtolower(trim($this->input('email')))]);
        }
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'min:2', 'max:255'],
            'email' => [
                'sometimes', 'required', 'string', 'email:rfc', 'max:255',
                Rule::unique(User::class, 'email')->ignore($this->user()),
            ],
            'phone' => ['sometimes', 'nullable', 'string', 'max:20', 'regex:'.RegisterRequest::PHONE_REGEX],
            'stakeholder_type' => ['sometimes', 'nullable', Rule::enum(StakeholderType::class)],
            'district' => ['sometimes', 'nullable', Rule::in(array_merge(...array_values(config('consultsense.divisions'))))],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'email.unique' => 'An account with this email address already exists.',
            'phone.regex' => 'Enter a valid phone number, for example +8801712345678.',
        ];
    }
}
