<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| All tests boot the Laravel application (Tests\TestCase). Unit tests
| as well, since they rely on Laravel helpers.
|
*/

pest()->extend(TestCase::class)->in('Feature', 'Unit');

pest()->use(RefreshDatabase::class)->in('Feature/Auth', 'Feature/Database', 'Feature/Consultation');

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

/** A password that satisfies Password::defaults(). */
const STRONG_PASSWORD = 'StrongPassword123!';

/**
 * Sends the following requests the way the React SPA does: from an origin in
 * SANCTUM_STATEFUL_DOMAINS, so Sanctum starts a session for them.
 */
function fromFrontend(): TestCase
{
    return test()->withHeaders([
        'Origin' => 'http://localhost:5173',
        'Referer' => 'http://localhost:5173/',
    ]);
}

/**
 * Real output of the Python service, recorded in tests/Fixtures/ai.
 *
 * @return array<string, mixed>
 */
function aiFixture(string $name): array
{
    return json_decode(file_get_contents(__DIR__."/Fixtures/ai/{$name}.json"), true, flags: JSON_THROW_ON_ERROR);
}
