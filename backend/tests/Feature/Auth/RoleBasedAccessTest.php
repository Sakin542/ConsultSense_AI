<?php

use App\Enums\UserRole;
use App\Models\User;

const FORBIDDEN = ['success' => false, 'message' => 'You are not authorized to perform this action.', 'data' => null];

it('returns 401 for guests on every protected route', function (string $method, string $uri) {
    $this->json($method, $uri)
        ->assertUnauthorized()
        ->assertExactJson(['success' => false, 'message' => 'Unauthenticated.', 'data' => null]);
})->with([
    ['GET', '/api/v1/me'],
    ['PUT', '/api/v1/profile'],
    ['PUT', '/api/v1/change-password'],
    ['GET', '/api/v1/dashboard'],
    ['POST', '/api/v1/logout'],
    ['GET', '/api/v1/email/verification-status'],
    ['POST', '/api/v1/email/verification-notification'],
    ['GET', '/api/v1/admin/dashboard'],
    ['GET', '/api/v1/admin/users'],
    ['PATCH', '/api/v1/admin/users/1/role'],
]);

it('shows citizens the citizen dashboard', function () {
    $this->actingAs(User::factory()->create())->getJson('/api/v1/dashboard')
        ->assertOk()
        ->assertJsonPath('data.dashboard', 'citizen');
});

it('refuses administrator routes to citizens', function (string $method, string $uri) {
    $citizen = User::factory()->create();
    $other = User::factory()->create();

    $this->actingAs($citizen)->json($method, str_replace('{user}', (string) $other->id, $uri), ['role' => 'admin'])
        ->assertForbidden()
        ->assertExactJson(FORBIDDEN);
})->with([
    ['GET', '/api/v1/admin/dashboard'],
    ['GET', '/api/v1/admin/users'],
    ['PATCH', '/api/v1/admin/users/{user}/role'],
]);

it('stops citizens from promoting themselves', function () {
    $citizen = User::factory()->create();

    $this->actingAs($citizen)->patchJson("/api/v1/admin/users/{$citizen->id}/role", ['role' => 'admin'])
        ->assertForbidden();

    expect($citizen->fresh()->hasRole(UserRole::User))->toBeTrue();
});

it('shows admins the admin dashboard statistics', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->count(2)->create();
    User::factory()->unverified()->create();

    $this->actingAs($admin)->getJson('/api/v1/admin/dashboard')
        ->assertOk()
        ->assertJsonPath('data.users.total', 4)
        ->assertJsonPath('data.users.unverified', 1)
        ->assertJsonPath('data.users.by_role', ['admin' => 1, 'user' => 3]);

    $this->actingAs($admin)->getJson('/api/v1/dashboard')->assertJsonPath('data.dashboard', 'admin');
});

it('lets admins list and filter users', function () {
    $admin = User::factory()->admin()->create(['name' => 'Admin Person']);
    User::factory()->create(['name' => 'Nusrat Jahan', 'email' => 'nusrat@example.com']);
    User::factory()->create(['name' => 'Rahim Uddin']);

    $this->actingAs($admin)->getJson('/api/v1/admin/users?search=nusrat')
        ->assertOk()
        ->assertJsonCount(1, 'data.users')
        ->assertJsonPath('data.users.0.email', 'nusrat@example.com')
        ->assertJsonMissingPath('data.users.0.password');

    $this->actingAs($admin)->getJson('/api/v1/admin/users?role=admin')
        ->assertJsonCount(1, 'data.users')
        ->assertJsonPath('data.meta.total', 1);
});

it('treats SQL in the user search as plain text', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)->getJson('/api/v1/admin/users?search='.urlencode("' OR 1=1 --"))
        ->assertOk()
        ->assertJsonCount(0, 'data.users');
});

it('rejects an unknown role filter or value', function () {
    $admin = User::factory()->admin()->create();
    $user = User::factory()->create();

    $this->actingAs($admin)->getJson('/api/v1/admin/users?role=superuser')
        ->assertUnprocessable()->assertJsonValidationErrors(['role']);

    $this->actingAs($admin)->patchJson("/api/v1/admin/users/{$user->id}/role", ['role' => 'superuser'])
        ->assertUnprocessable()->assertJsonValidationErrors(['role']);
});

it('lets admins change another user\'s role', function () {
    $admin = User::factory()->admin()->create();
    $user = User::factory()->create();

    $this->actingAs($admin)->patchJson("/api/v1/admin/users/{$user->id}/role", ['role' => 'admin'])
        ->assertOk()
        ->assertJsonPath('data.user.role', 'admin');

    expect($user->fresh()->isAdmin())->toBeTrue();
});

it('stops admins from changing their own role', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)->patchJson("/api/v1/admin/users/{$admin->id}/role", ['role' => 'user'])
        ->assertForbidden()
        ->assertExactJson(FORBIDDEN);

    expect($admin->fresh()->isAdmin())->toBeTrue();
});

it('requires admins to verify their email first', function () {
    $this->actingAs(User::factory()->admin()->unverified()->create())->getJson('/api/v1/admin/dashboard')
        ->assertForbidden()
        ->assertJsonPath('message', 'Your email address is not verified.');
});
