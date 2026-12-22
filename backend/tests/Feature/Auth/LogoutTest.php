<?php

use App\Models\User;

it('logs out and invalidates the session', function () {
    $user = User::factory()->create(['password' => STRONG_PASSWORD]);

    fromFrontend()->postJson('/api/v1/login', ['email' => $user->email, 'password' => STRONG_PASSWORD])->assertOk();
    fromFrontend()->getJson('/api/v1/me')->assertOk();

    fromFrontend()->postJson('/api/v1/logout')
        ->assertOk()
        ->assertExactJson(['success' => true, 'message' => 'Logged out successfully.', 'data' => null]);

    $this->assertGuest('web');

    // A real browser's next call is a fresh request; drop the guards the test client keeps in memory.
    $this->app['auth']->forgetGuards();
    fromFrontend()->getJson('/api/v1/me')->assertUnauthorized();
});

it('rejects logout without a session', function () {
    fromFrontend()->postJson('/api/v1/logout')
        ->assertUnauthorized()
        ->assertJsonPath('message', 'Unauthenticated.');
});
