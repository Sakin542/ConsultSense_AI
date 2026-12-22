<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Str;
use Symfony\Component\Mime\Email;

/**
 * Builds the branded HTML + plain-text account emails
 * (resources/views/emails/auth/action*.blade.php).
 */
final class BrandedMail
{
    public static function verifyEmail(User $user, string $url): MailMessage
    {
        $minutes = (int) config('auth.verification.expire', 60);

        return self::action('Verify your email address · ConsultSense AI', $url, [
            'preheader' => 'Confirm your email to start taking part in public consultations.',
            'badge' => 'Email verification',
            'accent' => '#138a72',
            'tint' => '#e3f6ec',
            'title' => 'Confirm your email address',
            'greeting' => 'Hello '.self::firstName($user).',',
            'lines' => [
                'Welcome to ConsultSense AI, and thank you for joining. Please confirm that this is your email address so we can activate your citizen account.',
                'Once verified, you can take part in consultations, share feedback and follow how your community’s voice shapes public decisions.',
            ],
            'actionText' => 'Verify email address',
            'expires' => "{$minutes} minutes",
            'notice' => 'If you didn’t create an account, you can safely ignore this email.',
            'closing' => 'Welcome aboard,',
        ]);
    }

    public static function resetPassword(User $user, string $url): MailMessage
    {
        $minutes = (int) config('auth.passwords.'.config('auth.defaults.passwords').'.expire', 60);

        return self::action('Reset your password · ConsultSense AI', $url, [
            'preheader' => 'Use this secure link to choose a new password.',
            'badge' => 'Password reset',
            'accent' => '#4c6ed1',
            'tint' => '#e8effd',
            'title' => 'Reset your password',
            'greeting' => 'Hello '.self::firstName($user).',',
            'lines' => [
                "We received a request to reset the password for your ConsultSense AI account ({$user->email}).",
                'Click the button below to choose a new password. For your security, you’ll be signed out of every device once it’s changed.',
            ],
            'actionText' => 'Reset password',
            'expires' => "{$minutes} minutes",
            'notice' => 'Didn’t request this? Just ignore this email and your password will stay the same.',
            'closing' => 'Stay safe,',
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private static function action(string $subject, string $url, array $data): MailMessage
    {
        return (new MailMessage)
            ->subject($subject)
            // A unique ID per email stops Gmail collapsing repeated
            // verification / reset emails into one conversation.
            ->withSymfonyMessage(fn (Email $email) => $email->getHeaders()->addTextHeader('X-Entity-Ref-ID', (string) Str::uuid()))
            ->action($data['actionText'], $url)
            ->view(['emails.auth.action', 'emails.auth.action-text'], [
                ...$data,
                'subject' => $subject,
                'actionUrl' => $url,
                'appName' => (string) config('app.name'),
                'frontendUrl' => rtrim((string) config('api.frontend_url'), '/'),
            ]);
    }

    private static function firstName(User $user): string
    {
        return explode(' ', trim((string) $user->name))[0] ?: 'there';
    }
}
