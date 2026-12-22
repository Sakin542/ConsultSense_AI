<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EmailVerificationController extends Controller
{
    /**
     * GET /email/verify/{id}/{hash} — the signed link from the email.
     * The `signed` middleware has already rejected tampered or expired links;
     * no login is needed, so the link works in any browser.
     */
    public function verify(string $id, string $hash): JsonResponse
    {
        $user = User::query()->find($id);

        if (! $user || ! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            throw new AuthorizationException('This link is invalid or has expired.');
        }

        if ($user->hasVerifiedEmail()) {
            return ApiResponse::success(['verified' => true], 'Your email address is already verified.');
        }

        $user->markEmailAsVerified();
        event(new Verified($user));

        return ApiResponse::success(['verified' => true], 'Your email address has been verified.');
    }

    public function send(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return ApiResponse::success(['verified' => true], 'Your email address is already verified.');
        }

        $user->sendEmailVerificationNotification();

        return ApiResponse::success(['verified' => false], 'A new verification link has been sent to your email address.');
    }

    public function status(Request $request): JsonResponse
    {
        $user = $request->user();

        return ApiResponse::success([
            'verified' => $user->hasVerifiedEmail(),
            'email_verified_at' => $user->email_verified_at?->toIso8601String(),
        ], 'Verification status retrieved.');
    }
}
