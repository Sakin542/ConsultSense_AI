<?php

namespace App\Http\Requests\Api\V1\Auth;

use App\Http\Requests\Api\ApiFormRequest;
use App\Models\User;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/**
 * Public registration. Any field not listed here (role, role_id, is_admin,
 * email_verified_at, ...) is rejected with a 422 by ApiFormRequest.
 */
class RegisterRequest extends ApiFormRequest
{
    public const PHONE_REGEX = '/^\+?[0-9\s\-()]{7,20}$/';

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
            'name' => ['required', 'string', 'min:2', 'max:255'],
            'email' => ['required', 'string', 'email:rfc', 'max:255', Rule::unique(User::class, 'email')],
            'password' => ['required', 'string', 'max:255', 'confirmed', Password::defaults()],
            'phone' => ['nullable', 'string', 'max:20', 'regex:'.self::PHONE_REGEX],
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
