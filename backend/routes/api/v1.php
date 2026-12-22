<?php

use App\Http\Controllers\Api\V1\HealthController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 — /api/v1
|--------------------------------------------------------------------------
|
| Add one route group per module as it is built, for example:
|
|   Route::prefix('auth')->name('auth.')->group(...);           // STEP 04
|   Route::apiResource('consultations', ConsultationController::class);
|   Route::apiResource('consultations.comments', CommentController::class)->shallow();
|   Route::prefix('ai')->name('ai.')->group(...);               // FastAPI results
|
| Controllers go in App\Http\Controllers\Api\V1, Form Requests in
| App\Http\Requests\Api\V1 (extending ApiFormRequest) and API Resources
| in App\Http\Resources\Api\V1.
|
*/

Route::get('health', HealthController::class)->name('health');
