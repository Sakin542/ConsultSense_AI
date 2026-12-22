<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Auth\RegisterRequest;
use App\Http\Resources\Api\V1\UserResource;
use App\Models\Role;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Auth\Events\Registered;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class RegisterController extends Controller
{
    public function __invoke(RegisterRequest $request): JsonResponse
    {
        $user = new User($request->safe()->only(['name', 'email', 'password', 'phone']));
        // The role is never taken from input: every public sign-up is a citizen.
        $user->role()->associate(Role::findByRole(UserRole::User));

        try {
            $user->save();
        } catch (UniqueConstraintViolationException) {
            // Two sign-ups with the same email raced past the unique rule.
            throw ValidationException::withMessages(['email' => ['An account with this email address already exists.']]);
        }

        event(new Registered($user)); // sends the verification email

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return ApiResponse::created(
            ['user' => new UserResource($user)],
            'Registration successful. Please check your email to verify your account.',
        );
    }
}
