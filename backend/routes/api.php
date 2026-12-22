<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Everything here is served under /api (see bootstrap/app.php) and runs
| through the "api" middleware group: JSON negotiation, security headers
| and rate limiting. Each API version lives in its own file so versions
| can evolve independently.
|
*/

Route::prefix('v1')
    ->name('api.v1.')
    ->group(base_path('routes/api/v1.php'));
