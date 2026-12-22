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

pest()->use(RefreshDatabase::class)->in('Feature/Auth', 'Feature/Database');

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
