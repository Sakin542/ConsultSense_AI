<?php

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;

const GENERIC_RESET_MESSAGE = 'If an account exists for that email address, a password reset link has been sent.';

/** Requests a reset link for the user and returns the token from the email. */
function requestResetToken(User $user): string
{
    test()->postJson('/api/v1/forgot-password', ['email' => $user->email])->assertOk();

    $token = null;
    Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use (&$token) {
        $token = $notification->token;

        return true;
    });

    return $token;
}

it('emails a reset link that opens the React app', function () {
    Notification::fake();
    $user = User::factory()->create(['email' => 'user@example.com']);

    $this->postJson('/api/v1/forgot-password', ['email' => 'user@example.com'])
        ->assertOk()
        ->assertExactJson(['success' => true, 'message' => GENERIC_RESET_MESSAGE, 'data' => null]);

    Notification::assertSentTo($user, ResetPassword::class, fn (ResetPassword $notification) => str_starts_with(
        $notification->toMail($user)->actionUrl,
        'http://localhost:5173/reset-password?token='
    ));
});

it('gives the same answer for unknown emails and sends nothing', function () {
    Notification::fake();

    $this->postJson('/api/v1/forgot-password', ['email' => 'nobody@example.com'])
        ->assertOk()
        ->assertExactJson(['success' => true, 'message' => GENERIC_RESET_MESSAGE, 'data' => null]);

    Notification::assertNothingSent();
});

it('resets the password with a valid token and signs out every session', function () {
    config(['session.driver' => 'database']);
    Notification::fake();
    $user = User::factory()->create();
    DB::table('sessions')->insert(['id' => 'stolen-session', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()]);
    $token = requestResetToken($user);

    $this->postJson('/api/v1/reset-password', [
        'token' => $token,
        'email' => $user->email,
        'password' => 'BrandNewPass9#',
        'password_confirmation' => 'BrandNewPass9#',
    ])->assertOk()->assertJsonPath('message', 'Your password has been reset. You can now log in with your new password.');

    expect(Hash::check('BrandNewPass9#', $user->fresh()->password))->toBeTrue();
    $this->assertDatabaseMissing('sessions', ['user_id' => $user->id]);
});

it('rejects an invalid token', function () {
    $user = User::factory()->create(['password' => STRONG_PASSWORD]);

    $this->postJson('/api/v1/reset-password', [
        'token' => 'not-a-real-token',
        'email' => $user->email,
        'password' => 'BrandNewPass9#',
        'password_confirmation' => 'BrandNewPass9#',
    ])->assertUnprocessable()->assertJsonPath('errors.token.0', 'This password reset link is invalid or has expired.');

    expect(Hash::check(STRONG_PASSWORD, $user->fresh()->password))->toBeTrue();
});

it('rejects an expired token', function () {
    Notification::fake();
    $user = User::factory()->create();
    $token = requestResetToken($user);

    $this->travel(61)->minutes();

    $this->postJson('/api/v1/reset-password', [
        'token' => $token,
        'email' => $user->email,
        'password' => 'BrandNewPass9#',
        'password_confirmation' => 'BrandNewPass9#',
    ])->assertUnprocessable()->assertJsonPath('errors.token.0', 'This password reset link is invalid or has expired.');
});

it('validates the new password', function () {
    Notification::fake();
    $user = User::factory()->create();
    $token = requestResetToken($user);

    $this->postJson('/api/v1/reset-password', [
        'token' => $token,
        'email' => $user->email,
        'password' => 'weak',
        'password_confirmation' => 'weak',
    ])->assertUnprocessable()->assertJsonValidationErrors(['password' => 'at least 8 characters']);
});

it('throttles repeated reset requests', function () {
    foreach (range(1, 5) as $attempt) {
        $this->postJson('/api/v1/forgot-password', ['email' => "user{$attempt}@example.com"])->assertOk();
    }

    $this->postJson('/api/v1/forgot-password', ['email' => 'user6@example.com'])->assertTooManyRequests();
});
