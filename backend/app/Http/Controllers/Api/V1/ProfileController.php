<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\UpdateProfileRequest;
use App\Http\Resources\Api\V1\UserResource;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    /** GET /me */
    public function show(Request $request): JsonResponse
    {
        return ApiResponse::success(['user' => new UserResource($request->user())], 'Authenticated user retrieved.');
    }

    /** PUT /profile — always the authenticated user's own account. */
    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $user->fill($request->validated());

        $emailChanged = $user->isDirty('email');

        if ($emailChanged) {
            $user->email_verified_at = null;
        }

        $user->save();

        if ($emailChanged) {
            $user->sendEmailVerificationNotification();
        }

        return ApiResponse::success(
            ['user' => new UserResource($user)],
            $emailChanged
                ? 'Profile updated. Please verify your new email address.'
                : 'Profile updated successfully.',
        );
    }
}
