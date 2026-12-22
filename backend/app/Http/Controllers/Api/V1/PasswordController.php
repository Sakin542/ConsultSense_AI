<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ChangePasswordRequest;
use App\Services\Auth\SessionService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class PasswordController extends Controller
{
    /** PUT /change-password — keeps this session, signs out every other one. */
    public function update(ChangePasswordRequest $request, SessionService $sessions): JsonResponse
    {
        $user = $request->user();
        $user->forceFill(['password' => $request->validated('password')])->save();

        if ($request->hasSession()) {
            $request->session()->regenerate();
            $sessions->revokeOthers($user, $request->session()->getId());
        } else {
            $sessions->revokeAll($user);
        }

        return ApiResponse::success(null, 'Password changed successfully. Other devices have been signed out.');
    }
}
