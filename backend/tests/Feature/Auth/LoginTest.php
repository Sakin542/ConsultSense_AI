<?php

use App\Enums\UserStatus;
use App\Models\User;

it('logs in with valid credentials and starts a session', function () {
    $user = User::factory()->create(['email' => 'user@example.com', 'password' => STRONG_PASSWORD]);

    fromFrontend()->postJson('/api/v1/login', ['email' => 'User@Example.com', 'password' => STRONG_PASSWORD])
        ->assertOk()
        ->assertJson([
            'success' => true,
            'message' => 'Login successful.',
            'data' => ['user' => ['id' => $user->id, 'email' => 'user@example.com', 'role' => 'user', 'email_verified' => true]],
        ])
        ->assertJsonMissingPath('data.user.password')
        ->assertJsonMissingPath('data.user.remember_token');

    $this->assertAuthenticatedAs($user, 'web');
    expect($user->fresh()->last_login_at)->not->toBeNull();
});

it('returns the same generic error for a wrong password or an unknown email', function (string $email) {
    User::factory()->create(['email' => 'user@example.com', 'password' => STRONG_PASSWORD]);

    fromFrontend()->postJson('/api/v1/login', ['email' => $email, 'password' => 'WrongPassword1!'])
        ->assertUnauthorized()
        ->assertExactJson(['success' => false, 'message' => 'Invalid credentials.', 'data' => null]);

    $this->assertGuest('web');
})->with(['wrong password' => 'user@example.com', 'unknown email' => 'nobody@example.com']);

it('validates the login payload', function () {
    fromFrontend()->postJson('/api/v1/login', ['email' => 'not-an-email'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email' => 'must be a valid email address', 'password' => 'required']);
});

it('locks an account out after five failed attempts', function () {
    User::factory()->create(['email' => 'user@example.com', 'password' => STRONG_PASSWORD]);

    foreach (range(1, 5) as $attempt) {
        fromFrontend()->postJson('/api/v1/login', ['email' => 'user@example.com', 'password' => 'WrongPassword1!'])
            ->assertUnauthorized();
    }

    // Even the correct password is refused while locked out.
    fromFrontend()->postJson('/api/v1/login', ['email' => 'user@example.com', 'password' => STRONG_PASSWORD])
        ->assertTooManyRequests()
        ->assertHeader('Retry-After')
        ->assertJsonPath('message', fn (string $message) => str_starts_with($message, 'Too many login attempts.'));

    $this->assertGuest('web');
});

it('lets unverified users log in but tells them to verify', function () {
    User::factory()->unverified()->create(['email' => 'new@example.com', 'password' => STRONG_PASSWORD]);

    fromFrontend()->postJson('/api/v1/login', ['email' => 'new@example.com', 'password' => STRONG_PASSWORD])
        ->assertOk()
        ->assertJsonPath('message', 'Login successful. Please verify your email address to unlock all features.')
        ->assertJsonPath('data.user.email_verified', false);
});

it('refuses session login from clients outside the trusted frontends', function () {
    User::factory()->create(['email' => 'user@example.com', 'password' => STRONG_PASSWORD]);

    $this->postJson('/api/v1/login', ['email' => 'user@example.com', 'password' => STRONG_PASSWORD])
        ->assertStatus(400);

    $this->assertGuest('web');
});

it('refuses suspended and deactivated accounts even with the right password', function (UserStatus $status) {
    $user = User::factory()->create(['email' => 'user@example.com', 'password' => STRONG_PASSWORD]);
    $user->forceFill(['status' => $status])->save();

    fromFrontend()->postJson('/api/v1/login', ['email' => 'user@example.com', 'password' => STRONG_PASSWORD])
        ->assertUnauthorized()
        ->assertJsonPath('message', 'This account is not active. Please contact support.');

    $this->assertGuest('web');
})->with([UserStatus::Suspended, UserStatus::Deactivated]);
