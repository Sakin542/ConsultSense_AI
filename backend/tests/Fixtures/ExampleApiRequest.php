<?php

namespace Tests\Fixtures;

use App\Http\Requests\Api\ApiFormRequest;

/**
 * Test-only request exercising the validation foundation.
 */
class ExampleApiRequest extends ApiFormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'age' => ['nullable', 'integer', 'min:13', 'max:120'],
            'starts_at' => ['nullable', 'date'],
            'tags' => ['sometimes', 'array', 'max:5'],
            'tags.*' => ['string', 'max:50'],
        ];
    }
}
