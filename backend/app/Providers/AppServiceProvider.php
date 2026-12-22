<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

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
    }

    /**
     * Default limiter for every /api route: per user when authenticated,
     * otherwise per IP. Tighter limiters (login, comment posting) can be
     * added next to it as modules are built.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(config('api.rate_limit'))
                ->by($request->user()?->getAuthIdentifier() ?: $request->ip());
        });
    }

    private function configureSafety(): void
    {
        // Outside production, fail loudly on lazy loading, silently discarded
        // attributes and missing attributes, so mistakes surface in development.
        Model::shouldBeStrict(! $this->app->isProduction());

        // Block migrate:fresh, db:wipe and similar commands in production.
        DB::prohibitDestructiveCommands($this->app->isProduction());
    }
}
