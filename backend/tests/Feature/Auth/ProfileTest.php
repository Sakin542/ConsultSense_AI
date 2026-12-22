<?php

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;

it('returns the authenticated user without sensitive fields', function () {
    $user = User::factory()->create(['name' => 'Rahim Uddin']);

    $this->actingAs($user)->getJson('/api/v1/me')
        ->assertOk()
        ->assertJsonPath('data.user.name', 'Rahim Uddin')
        ->assertJsonPath('data.user.role', 'user')
        ->assertJsonPath('data.user.role_label', 'Citizen')
        ->assertJsonPath('data.user.permissions', fn (array $permissions) => in_array('submit-comments', $permissions, true))
        ->assertJsonMissingPath('data.user.password')
        ->assertJsonMissingPath('data.user.remember_token')
        ->assertJsonMissingPath('data.user.role_id');
});

it('updates the name and phone on the own profile', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->putJson('/api/v1/profile', ['name' => 'New Name', 'phone' => '01712 345678'])
        ->assertOk()
        ->assertJsonPath('message', 'Profile updated successfully.')
        ->assertJsonPath('data.user.name', 'New Name');

    expect($user->fresh())->name->toBe('New Name')->phone->toBe('01712 345678');
});

it('refuses role changes through the profile endpoint', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->putJson('/api/v1/profile', ['name' => 'Still Citizen', 'role' => 'admin'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.role.0', 'The role field is not allowed.');

    $fresh = $user->fresh();
    expect($fresh->hasRole(UserRole::User))->toBeTrue()
        ->and($fresh->name)->not->toBe('Still Citizen');
});

it('requires re-verification after an email change', function () {
    Notification::fake();
    $user = User::factory()->create();

    $this->actingAs($user)->putJson('/api/v1/profile', ['email' => 'changed@example.com'])
        ->assertOk()
        ->assertJsonPath('message', 'Profile updated. Please verify your new email address.')
        ->assertJsonPath('data.user.email_verified', false);

    Notification::assertSentTo($user, VerifyEmail::class);
});

it('rejects an email that belongs to someone else', function () {
    User::factory()->create(['email' => 'taken@example.com']);

    $this->actingAs(User::factory()->create())->putJson('/api/v1/profile', ['email' => 'taken@example.com'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.email.0', 'An account with this email address already exists.');
});

it('changes the password and signs out other sessions', function () {
    config(['session.driver' => 'database']);
    $user = User::factory()->create(['password' => STRONG_PASSWORD]);
    DB::table('sessions')->insert([
        ['id' => 'other-device-1', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()],
        ['id' => 'other-device-2', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()],
    ]);

    $this->actingAs($user)->putJson('/api/v1/change-password', [
        'current_password' => STRONG_PASSWORD,
        'password' => 'EvenStronger456?',
        'password_confirmation' => 'EvenStronger456?',
    ])->assertOk()->assertJsonPath('message', 'Password changed successfully. Other devices have been signed out.');

    expect(Hash::check('EvenStronger456?', $user->fresh()->password))->toBeTrue();
    $this->assertDatabaseMissing('sessions', ['user_id' => $user->id]);
    $this->assertAuthenticatedAs($user, 'web');
});

it('requires the correct current password', function () {
    $user = User::factory()->create(['password' => STRONG_PASSWORD]);

    $this->actingAs($user)->putJson('/api/v1/change-password', [
        'current_password' => 'NotMyPassword1!',
        'password' => 'EvenStronger456?',
        'password_confirmation' => 'EvenStronger456?',
    ])->assertUnprocessable()->assertJsonPath('errors.current_password.0', 'Your current password is incorrect.');

    expect(Hash::check(STRONG_PASSWORD, $user->fresh()->password))->toBeTrue();
});

it('rejects reusing the current password', function () {
    $user = User::factory()->create(['password' => STRONG_PASSWORD]);

    $this->actingAs($user)->putJson('/api/v1/change-password', [
        'current_password' => STRONG_PASSWORD,
        'password' => STRONG_PASSWORD,
        'password_confirmation' => STRONG_PASSWORD,
    ])->assertUnprocessable()->assertJsonPath('errors.password.0', 'Your new password must be different from your current password.');
});
