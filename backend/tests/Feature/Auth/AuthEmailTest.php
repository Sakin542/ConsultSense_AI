<?php

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Symfony\Component\Mime\Email;

it('renders the branded verification email', function () {
    $user = User::factory()->unverified()->create(['name' => 'Nusrat Jahan']);
    $mail = (new VerifyEmail)->toMail($user);
    $html = (string) $mail->render();

    expect($mail->subject)->toBe('Verify your email address · ConsultSense AI')
        ->and($html)
        ->toContain('ConsultSense')
        ->not->toContain('<img')
        ->toContain('Confirm your email address')
        ->toContain('Hello Nusrat,')
        ->toContain('href="'.e($mail->actionUrl).'"')
        ->toContain('This link expires in 60 minutes.');
});

it('renders the branded password reset email with the frontend link', function () {
    $user = User::factory()->create(['email' => 'user@example.com']);
    $mail = (new ResetPassword('reset-token-123'))->toMail($user);

    expect($mail->subject)->toBe('Reset your password · ConsultSense AI')
        ->and($mail->actionUrl)->toBe('http://localhost:5173/reset-password?token=reset-token-123&email=user%40example.com')
        ->and((string) $mail->render())->toContain('Reset your password')->toContain('(user@example.com)');
});

it('gives every email a unique entity id so Gmail does not thread them', function () {
    $user = User::factory()->unverified()->create();
    $ids = collect(range(1, 2))->map(function () use ($user) {
        $email = new Email;
        foreach ((new VerifyEmail)->toMail($user)->callbacks as $callback) {
            $callback($email);
        }

        return $email->getHeaders()->get('X-Entity-Ref-ID')?->getBodyAsString();
    });

    expect($ids->filter())->toHaveCount(2)
        ->and($ids->unique())->toHaveCount(2);
});

it('escapes user-provided names in the email', function () {
    $user = User::factory()->unverified()->create(['name' => "<script>alert('x')</script> Evil"]);

    $html = (string) (new VerifyEmail)->toMail($user)->render();

    expect($html)
        ->toContain('&lt;script&gt;')
        ->not->toContain("<script>alert('x')</script>");
});
