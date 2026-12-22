<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Base class for every API Form Request.
 *
 * - Authorization defaults to "allowed"; policies are added in STEP 04.
 * - Fields that have no validation rule are rejected, so clients cannot
 *   slip unexpected attributes past validation. Set $allowUnknownFields
 *   to true on a request that must accept free-form keys.
 * - Failed validation is rendered centrally by ApiExceptionRenderer as
 *   { success: false, message: "Validation failed.", errors: {...} }.
 */
abstract class ApiFormRequest extends FormRequest
{
    protected bool $allowUnknownFields = false;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        if ($this->allowUnknownFields) {
            return [];
        }

        return [function (Validator $validator): void {
            $allowed = collect(array_keys($this->rules()))
                ->map(fn (string $key) => explode('.', $key)[0])
                // A "confirmed" rule on `password` expects `password_confirmation`.
                ->flatMap(fn (string $key) => [$key, "{$key}_confirmation"])
                ->unique()
                ->all();

            foreach (array_diff(array_keys($this->all()), $allowed) as $field) {
                $validator->errors()->add($field, "The {$field} field is not allowed.");
            }
        }];
    }
}
