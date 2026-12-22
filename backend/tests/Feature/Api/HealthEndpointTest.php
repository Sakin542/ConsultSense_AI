<?php

use Illuminate\Support\Facades\DB;

it('boots the application', function () {
    expect(app()->isBooted())->toBeTrue()
        ->and(config('app.name'))->toBe('ConsultSense AI');
});

it('reports a healthy API on GET /api/v1/health', function () {
    $this->getJson('/api/v1/health')
        ->assertOk()
        ->assertJson([
            'success' => true,
            'message' => 'API is working successfully.',
            'data' => [
                'status' => 'healthy',
                'api_version' => 'v1',
                'services' => ['database' => 'up'],
            ],
        ])
        ->assertJsonStructure(['success', 'message', 'data' => ['status', 'api_version', 'services', 'timestamp']]);
});

it('serves the API only under the /api/v1 prefix', function () {
    $this->getJson('/api/v1/health')->assertOk();
    $this->getJson('/api/health')->assertNotFound();
    $this->getJson('/health')->assertNotFound();
});

it('returns JSON even when the client does not ask for it', function () {
    $this->get('/api/v1/health', ['Accept' => 'text/html'])
        ->assertOk()
        ->assertHeader('Content-Type', 'application/json');
});

it('adds security and rate-limit headers', function () {
    $this->getJson('/api/v1/health')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'DENY')
        ->assertHeader('X-RateLimit-Limit', '60');
});

it('reports 503 without leaking details when the database is down', function () {
    config([
        'database.connections.mysql.host' => '127.0.0.1',
        'database.connections.mysql.port' => 1,
        'database.connections.mysql.password' => 'super-secret-password',
    ]);
    DB::purge('mysql');

    $response = $this->getJson('/api/v1/health')
        ->assertStatus(503)
        ->assertJson([
            'success' => false,
            'data' => ['status' => 'degraded', 'services' => ['database' => 'down']],
        ]);

    expect($response->getContent())
        ->not->toContain('super-secret-password')
        ->not->toContain('127.0.0.1')
        ->not->toContain('SQLSTATE');
});
