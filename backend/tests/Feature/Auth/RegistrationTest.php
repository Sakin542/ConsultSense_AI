<?php

use App\Enums\UserRole;
use App\Models\Role;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;

function registrationPayload(array $overrides = []): array
{
    return [
        'name' => 'Example User',
        'email' => 'user@example.com',
        'password' => STRONG_PASSWORD,
        'password_confirmation' => STRONG_PASSWORD,
        ...$overrides,
    ];
}

it('registers a citizen, hashes the password and logs them in', function () {
    Notification::fake();

    fromFrontend()->postJson('/api/v1/register', registrationPayload(['phone' => '+8801712345678']))
        ->assertCreated()
        ->assertJson([
            'success' => true,
            'message' => 'Registration successful. Please check your email to verify your account.',
            'data' => ['user' => [
                'name' => 'Example User',
                'email' => 'user@example.com',
                'phone' => '+8801712345678',
                'role' => 'user',
                'email_verified' => false,
            ]],
        ])
        ->assertJsonMissingPath('data.user.password');

    $user = User::query()->where('email', 'user@example.com')->firstOrFail();

    expect($user->role->name)->toBe(UserRole::User)
        ->and($user->password)->not->toBe(STRONG_PASSWORD)
        ->and(Hash::check(STRONG_PASSWORD, $user->password))->toBeTrue();

    $this->assertAuthenticatedAs($user, 'web');
});

it('sends a verification email that links to the React app', function () {
    Notification::fake();

    fromFrontend()->postJson('/api/v1/register', registrationPayload())->assertCreated();

    Notification::assertSentTo(
        User::query()->firstOrFail(),
        VerifyEmail::class,
        fn (VerifyEmail $notification, array $channels, User $user) => str_starts_with(
            $notification->toMail($user)->actionUrl,
            "http://localhost:5173/verify-email/{$user->id}/"
        ),
    );
});

it('rejects an email that is already registered, ignoring case', function () {
    User::factory()->create(['email' => 'taken@example.com']);

    fromFrontend()->postJson('/api/v1/register', registrationPayload(['email' => 'Taken@Example.com']))
        ->assertUnprocessable()
        ->assertJsonPath('errors.email.0', 'An account with this email address already exists.');

    expect(User::query()->count())->toBe(1);
});

it('requires name, email and password', function () {
    fromFrontend()->postJson('/api/v1/register', [])
        ->assertUnprocessable()
        ->assertJsonPath('message', 'Validation failed.')
        ->assertJsonPath('errors.name.0', 'The name field is required.')
        ->assertJsonPath('errors.email.0', 'The email field is required.')
        ->assertJsonPath('errors.password.0', 'The password field is required.');
});

it('rejects invalid input', function (array $overrides, string $field, string $message) {
    fromFrontend()->postJson('/api/v1/register', registrationPayload($overrides))
        ->assertUnprocessable()
        ->assertJsonValidationErrors([$field => $message]);

    expect(User::query()->count())->toBe(0);
})->with([
    'invalid email' => [['email' => 'not-an-email'], 'email', 'must be a valid email address'],
    'confirmation mismatch' => [['password_confirmation' => 'Different123!'], 'password', 'confirmation does not match'],
    'too short' => [['password' => 'Ab1!', 'password_confirmation' => 'Ab1!'], 'password', 'at least 8 characters'],
    'no uppercase' => [['password' => 'lowercase123!', 'password_confirmation' => 'lowercase123!'], 'password', 'one uppercase and one lowercase'],
    'no number' => [['password' => 'NoNumbersHere!', 'password_confirmation' => 'NoNumbersHere!'], 'password', 'at least one number'],
    'no symbol' => [['password' => 'NoSymbols123', 'password_confirmation' => 'NoSymbols123'], 'password', 'at least one symbol'],
    'invalid phone' => [['phone' => 'call me'], 'phone', 'Enter a valid phone number'],
]);

it('never lets a user choose their own role', function (array $privileged, string $field) {
    fromFrontend()->postJson('/api/v1/register', registrationPayload($privileged))
        ->assertUnprocessable()
        ->assertJsonPath("errors.{$field}.0", "The {$field} field is not allowed.");

    expect(User::query()->count())->toBe(0);
})->with([
    'role' => [['role' => 'admin'], 'role'],
    'role_id' => [fn () => ['role_id' => Role::findByRole(UserRole::Admin)->id], 'role_id'],
    'is_admin' => [['is_admin' => true], 'is_admin'],
    'email_verified_at' => [['email_verified_at' => '2026-01-01'], 'email_verified_at'],
]);

it('refuses session registration from clients outside the trusted frontends', function () {
    $this->postJson('/api/v1/register', registrationPayload())
        ->assertStatus(400)
        ->assertJsonPath('success', false);

    expect(User::query()->count())->toBe(0);
});
