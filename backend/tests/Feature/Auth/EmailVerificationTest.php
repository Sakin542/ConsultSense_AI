<?php

use App\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;

/** The relative signed API URL the frontend calls after the user clicks the email link. */
function verificationUrl(User $user, ?string $hash = null): string
{
    return URL::temporarySignedRoute(
        'api.v1.verification.verify',
        now()->addMinutes(60),
        ['id' => $user->id, 'hash' => $hash ?? sha1($user->email)],
        absolute: false,
    );
}

it('verifies the account from a valid signed link', function () {
    Event::fake([Verified::class]);
    $user = User::factory()->unverified()->create();

    $this->getJson(verificationUrl($user))
        ->assertOk()
        ->assertExactJson(['success' => true, 'message' => 'Your email address has been verified.', 'data' => ['verified' => true]]);

    expect($user->fresh()->hasVerifiedEmail())->toBeTrue();
    Event::assertDispatched(Verified::class);
});

it('rejects a link whose hash does not match the email', function () {
    $user = User::factory()->unverified()->create();

    $this->getJson(verificationUrl($user, hash: sha1('someone-else@example.com')))
        ->assertForbidden()
        ->assertJsonPath('message', 'This link is invalid or has expired.');

    expect($user->fresh()->hasVerifiedEmail())->toBeFalse();
});

it('rejects a tampered signature', function () {
    $user = User::factory()->unverified()->create();

    $this->getJson(verificationUrl($user).'0')
        ->assertForbidden()
        ->assertJsonPath('message', 'This link is invalid or has expired.');

    expect($user->fresh()->hasVerifiedEmail())->toBeFalse();
});

it('rejects an expired link', function () {
    $user = User::factory()->unverified()->create();
    $url = verificationUrl($user);

    $this->travel(61)->minutes();

    $this->getJson($url)
        ->assertForbidden()
        ->assertJsonPath('message', 'This link is invalid or has expired.');

    expect($user->fresh()->hasVerifiedEmail())->toBeFalse();
});

it('resends the verification email on request', function () {
    Notification::fake();
    $user = User::factory()->unverified()->create();

    $this->actingAs($user)->postJson('/api/v1/email/verification-notification')
        ->assertOk()
        ->assertJsonPath('message', 'A new verification link has been sent to your email address.');

    Notification::assertSentTo($user, VerifyEmail::class);
});

it('does not resend once the email is verified', function () {
    Notification::fake();

    $this->actingAs(User::factory()->create())->postJson('/api/v1/email/verification-notification')
        ->assertOk()
        ->assertJsonPath('message', 'Your email address is already verified.');

    Notification::assertNothingSent();
});

it('throttles resend requests', function () {
    Notification::fake();
    $user = User::factory()->unverified()->create();

    foreach (range(1, 6) as $attempt) {
        $this->actingAs($user)->postJson('/api/v1/email/verification-notification')->assertOk();
    }

    $this->actingAs($user)->postJson('/api/v1/email/verification-notification')->assertTooManyRequests();
});

it('reports the verification status', function () {
    $this->actingAs(User::factory()->unverified()->create())->getJson('/api/v1/email/verification-status')
        ->assertOk()
        ->assertJsonPath('data.verified', false)
        ->assertJsonPath('data.email_verified_at', null);
});
