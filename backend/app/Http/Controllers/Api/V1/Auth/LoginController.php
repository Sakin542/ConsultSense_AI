<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Auth\LoginRequest;
use App\Http\Resources\Api\V1\UserResource;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class LoginController extends Controller
{
    /**
     * Unverified users may log in (so they can resend the verification
     * email) but routes behind the `verified` middleware stay closed to them.
     */
    public function __invoke(LoginRequest $request): JsonResponse
    {
        $user = $request->authenticate();

        // New session ID on login prevents session fixation.
        $request->session()->regenerate();

        $user->forceFill(['last_login_at' => now()])->saveQuietly();

        return ApiResponse::success(
            ['user' => new UserResource($user)],
            $user->hasVerifiedEmail()
                ? 'Login successful.'
                : 'Login successful. Please verify your email address to unlock all features.',
        );
    }
}
