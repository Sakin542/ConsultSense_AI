<?php

it('allows preflight requests from the configured frontend origin', function (string $origin) {
    $this->options('/api/v1/health', [], [
        'Origin' => $origin,
        'Access-Control-Request-Method' => 'POST',
        'Access-Control-Request-Headers' => 'Content-Type, Authorization',
    ])
        ->assertNoContent()
        ->assertHeader('Access-Control-Allow-Origin', $origin)
        ->assertHeader('Access-Control-Allow-Credentials', 'true');
})->with(['http://localhost:5173', 'http://localhost:5174']);

it('adds CORS headers to real requests from the frontend', function () {
    $this->getJson('/api/v1/health', ['Origin' => 'http://localhost:5173'])
        ->assertOk()
        ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
});

it('does not allow unknown origins', function () {
    $this->getJson('/api/v1/health', ['Origin' => 'https://evil.example'])
        ->assertHeaderMissing('Access-Control-Allow-Origin');
});

it('never configures a wildcard origin', function () {
    expect(config('cors.allowed_origins'))->not->toContain('*')
        ->and(config('cors.supports_credentials'))->toBeTrue();
});
