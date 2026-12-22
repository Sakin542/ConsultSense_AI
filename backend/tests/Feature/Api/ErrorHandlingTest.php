<?php

use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Support\Facades\Route;
use Symfony\Component\HttpKernel\Exception\ServiceUnavailableHttpException;

/** Registers a throwaway route under the api middleware group for this test. */
function apiRoute(string $method, string $uri, Closure $action): void
{
    Route::middleware('api')->prefix('api/v1')->{$method}($uri, $action);
}

it('returns a JSON 404 for unknown API routes', function () {
    $this->getJson('/api/v1/does-not-exist')
        ->assertNotFound()
        ->assertExactJson([
            'success' => false,
            'message' => 'The requested resource was not found.',
            'data' => null,
        ]);
});

it('returns 405 for an unsupported HTTP method', function () {
    $this->postJson('/api/v1/health')
        ->assertStatus(405)
        ->assertExactJson([
            'success' => false,
            'message' => 'This HTTP method is not allowed for the requested endpoint.',
            'data' => null,
        ]);
});

it('maps common exceptions to the right status codes', function (string $uri, Closure $throw, int $status, string $message) {
    apiRoute('get', $uri, $throw);

    $this->getJson("/api/v1/{$uri}")
        ->assertStatus($status)
        ->assertExactJson(['success' => false, 'message' => $message, 'data' => null]);
})->with([
    '400 bad request' => ['bad', fn () => abort(400), 400, 'Bad request.'],
    '401 unauthenticated' => ['unauth', fn () => throw new AuthenticationException, 401, 'Unauthenticated.'],
    '403 forbidden' => ['forbidden', fn () => throw new AuthorizationException, 403, 'You are not authorized to perform this action.'],
    '403 custom message' => ['owner', fn () => abort(403, 'Only the owner can edit this.'), 403, 'Only the owner can edit this.'],
    '404 missing model' => ['model', fn () => User::findOrFail(999999), 404, 'The requested resource was not found.'],
    '503 unavailable' => ['down', fn () => throw new ServiceUnavailableHttpException, 503, 'The service is temporarily unavailable. Please try again later.'],
]);

it('returns 429 with Retry-After once the rate limit is exceeded', function () {
    config(['api.rate_limit' => 2]);

    $this->getJson('/api/v1/health')->assertOk();
    $this->getJson('/api/v1/health')->assertOk();

    $this->getJson('/api/v1/health')
        ->assertStatus(429)
        ->assertHeader('Retry-After')
        ->assertJson([
            'success' => false,
            'message' => 'Too many requests. Please slow down and try again later.',
            'data' => null,
        ]);
});

it('hides exception details on 500 errors in production', function () {
    config(['app.debug' => false]);
    app()->detectEnvironment(fn () => 'production');
    apiRoute('get', 'explode', fn () => throw new RuntimeException('DB_PASSWORD=hunter2 token=abc123'));

    $response = $this->getJson('/api/v1/explode')
        ->assertStatus(500)
        ->assertExactJson([
            'success' => false,
            'message' => 'An unexpected error occurred.',
            'data' => null,
        ]);

    expect($response->getContent())
        ->not->toContain('hunter2')
        ->not->toContain('abc123')
        ->not->toContain('trace')
        ->not->toContain('RuntimeException');
});

it('never shows debug details even if APP_DEBUG is accidentally on in production', function () {
    config(['app.debug' => true]);
    app()->detectEnvironment(fn () => 'production');
    apiRoute('get', 'explode', fn () => throw new RuntimeException('secret-value'));

    $response = $this->getJson('/api/v1/explode')->assertStatus(500);

    expect($response->json())->not->toHaveKey('debug')
        ->and($response->getContent())->not->toContain('secret-value');
});

it('includes debug details locally when APP_DEBUG is on', function () {
    config(['app.debug' => true]);
    apiRoute('get', 'explode', fn () => throw new RuntimeException('local-only detail'));

    $this->getJson('/api/v1/explode')
        ->assertStatus(500)
        ->assertJsonPath('debug.message', 'local-only detail')
        ->assertJsonMissingPath('debug.trace');
});
