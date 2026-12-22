<?php

use App\Support\ApiResponse;
use Illuminate\Support\Facades\Route;
use Tests\Fixtures\ExampleApiRequest;

beforeEach(function () {
    Route::middleware('api')->prefix('api/v1')->post('validation-probe', function (ExampleApiRequest $request) {
        return ApiResponse::success($request->validated(), 'Valid.');
    });
});

it('returns structured validation errors', function () {
    $this->postJson('/api/v1/validation-probe', [])
        ->assertStatus(422)
        ->assertExactJson([
            'success' => false,
            'message' => 'Validation failed.',
            'errors' => [
                'name' => ['The name field is required.'],
                'email' => ['The email field is required.'],
            ],
        ]);
});

it('validates types, formats and lengths', function () {
    $this->postJson('/api/v1/validation-probe', [
        'name' => str_repeat('a', 256),
        'email' => 'not-an-email',
        'age' => 'twelve',
        'starts_at' => 'not-a-date',
        'tags' => ['ok', str_repeat('x', 51)],
    ])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['name', 'email', 'age', 'starts_at', 'tags.1'], 'errors');
});

it('rejects fields that have no validation rule', function () {
    $this->postJson('/api/v1/validation-probe', [
        'name' => 'Rahim',
        'email' => 'rahim@example.com',
        'is_admin' => true,
    ])
        ->assertStatus(422)
        ->assertJsonPath('errors.is_admin.0', 'The is_admin field is not allowed.');
});

it('accepts a valid request with optional fields omitted', function () {
    $this->postJson('/api/v1/validation-probe', [
        'name' => 'Rahim',
        'email' => 'rahim@example.com',
    ])
        ->assertOk()
        ->assertJson(['success' => true, 'data' => ['name' => 'Rahim', 'email' => 'rahim@example.com']]);
});
