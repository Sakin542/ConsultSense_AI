<?php

use App\Http\Controllers\Api\V1\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\V1\Admin\UserRoleController;
use App\Http\Controllers\Api\V1\Auth\EmailVerificationController;
use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\NewPasswordController;
use App\Http\Controllers\Api\V1\Auth\PasswordResetLinkController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\PasswordController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Models\User;
use Illuminate\Routing\Middleware\ValidateSignature;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 — /api/v1
|--------------------------------------------------------------------------
|
| Authentication is Sanctum SPA (cookie + session) for the React app:
|   1. GET /sanctum/csrf-cookie   2. POST /api/v1/login   3. call protected routes
|
| Add one route group per module as it is built. Controllers go in
| App\Http\Controllers\Api\V1, Form Requests in App\Http\Requests\Api\V1
| (extending ApiFormRequest), API Resources in App\Http\Resources\Api\V1.
|
*/

Route::get('health', HealthController::class)->name('health');

// --- Public authentication ----------------------------------------------
Route::middleware('frontend')->group(function () {
    Route::post('register', RegisterController::class)->middleware('throttle:register')->name('register');
    Route::post('login', LoginController::class)->middleware('throttle:login')->name('login');
});

Route::middleware('throttle:password-reset')->group(function () {
    Route::post('forgot-password', PasswordResetLinkController::class)->name('password.email');
    Route::post('reset-password', NewPasswordController::class)->name('password.store');
});

Route::get('email/verify/{id}/{hash}', [EmailVerificationController::class, 'verify'])
    ->middleware([ValidateSignature::relative(), 'throttle:verification'])
    ->whereNumber('id')
    ->name('verification.verify');

// --- Authenticated (any role, verified or not) ---------------------------
Route::middleware('auth:sanctum')->group(function () {
    Route::post('logout', LogoutController::class)->middleware('frontend')->name('logout');

    Route::get('me', [ProfileController::class, 'show'])->name('me');
    Route::put('profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::put('change-password', [PasswordController::class, 'update'])->name('password.change');
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::get('email/verification-status', [EmailVerificationController::class, 'status'])->name('verification.status');
    Route::post('email/verification-notification', [EmailVerificationController::class, 'send'])
        ->middleware('throttle:verification')
        ->name('verification.send');

    // --- Administration: verified admins only ---------------------------
    Route::prefix('admin')->name('admin.')->middleware(['verified', 'role:admin'])->group(function () {
        Route::get('dashboard', AdminDashboardController::class)
            ->middleware('can:access-admin-dashboard')
            ->name('dashboard');
        Route::get('users', [AdminUserController::class, 'index'])
            ->middleware('can:viewAny,'.User::class)
            ->name('users.index');
        Route::patch('users/{user}/role', [UserRoleController::class, 'update'])
            ->middleware('can:updateRole,user')
            ->name('users.role.update');
    });
});
