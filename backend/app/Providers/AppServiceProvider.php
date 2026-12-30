<?php

namespace App\Providers;

use App\Enums\Permission;
use App\Models\User;
use App\Support\BrandedMail;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureRateLimiting();
        $this->configureSafety();
        $this->configureAuthorization();
        $this->configurePasswords();
        $this->configureAuthLinks();
    }

    /**
     * "api" applies to every /api route. The others protect auth endpoints
     * from brute force and email flooding; LoginRequest additionally locks
     * an email + IP pair after 5 failed attempts.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(config('api.rate_limit'))
                ->by($request->user()?->getAuthIdentifier() ?: $request->ip());
        });

        RateLimiter::for('login', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));

        RateLimiter::for('register', fn (Request $request) => Limit::perMinute(5)->by($request->ip()));

        RateLimiter::for('password-reset', fn (Request $request) => [
            Limit::perMinute(5)->by('ip:'.$request->ip()),
            Limit::perHour(10)->by('email:'.Str::lower((string) $request->input('email'))),
        ]);

        // Every call can cost money at the language model provider.
        RateLimiter::for('ai', fn (Request $request) => Limit::perMinute(10)
            ->by('ai:'.($request->user('sanctum')?->getAuthIdentifier() ?: $request->ip())));

        RateLimiter::for('participate', fn (Request $request) => Limit::perMinute(10)->by('write:'.$request->user()?->getAuthIdentifier()));

        RateLimiter::for('verification', fn (Request $request) => Limit::perMinute(6)
            ->by($request->user()?->getAuthIdentifier() ?: $request->ip()));
    }

    private function configureSafety(): void
    {
        // Outside production, fail loudly on lazy loading, silently discarded
        // attributes and missing attributes, so mistakes surface in development.
        Model::shouldBeStrict(! $this->app->isProduction());

        // Block migrate:fresh, db:wipe and similar commands in production.
        DB::prohibitDestructiveCommands($this->app->isProduction());
    }

    /**
     * One Gate per permission, resolved from the user's role
     * (see App\Enums\UserRole::permissions()).
     */
    private function configureAuthorization(): void
    {
        foreach (Permission::cases() as $permission) {
            Gate::define($permission->value, fn (User $user) => $user->hasPermission($permission));
        }
    }

    private function configurePasswords(): void
    {
        Password::defaults(function () {
            $rule = Password::min(8)->max(255)->letters()->mixedCase()->numbers()->symbols();

            // Checks the Have I Been Pwned range API; skipped outside production.
            return $this->app->isProduction() ? $rule->uncompromised() : $rule;
        });
    }

    /**
     * Email links open the React app, which then calls the API. The
     * verification signature is relative (path + query only), so it stays
     * valid behind proxies and regardless of the API host name.
     */
    private function configureAuthLinks(): void
    {
        $frontend = fn (string $path) => rtrim((string) config('api.frontend_url'), '/').$path;

        VerifyEmail::createUrlUsing(function (User $user) use ($frontend) {
            $hash = sha1($user->getEmailForVerification());

            $signed = URL::temporarySignedRoute(
                'api.v1.verification.verify',
                now()->addMinutes((int) config('auth.verification.expire', 60)),
                ['id' => $user->getKey(), 'hash' => $hash],
                absolute: false,
            );

            return $frontend("/verify-email/{$user->getKey()}/{$hash}?".parse_url($signed, PHP_URL_QUERY));
        });

        $resetUrl = fn (User $user, string $token) => $frontend('/reset-password?'.http_build_query([
            'token' => $token,
            'email' => $user->getEmailForPasswordReset(),
        ]));

        ResetPassword::createUrlUsing($resetUrl);

        // Branded HTML emails (resources/views/emails) instead of Laravel's default template.
        VerifyEmail::toMailUsing(fn (User $user, string $url) => BrandedMail::verifyEmail($user, $url));
        ResetPassword::toMailUsing(fn (User $user, string $token) => BrandedMail::resetPassword($user, $resetUrl($user, $token)));
    }
}
