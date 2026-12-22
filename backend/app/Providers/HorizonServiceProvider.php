<?php

namespace App\Providers;

use App\Enums\Permission;
use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Laravel\Horizon\HorizonApplicationServiceProvider;

/**
 * Horizon (queue dashboard at /horizon) runs inside Docker only: it needs
 * the pcntl/posix PHP extensions, which native Windows PHP does not have.
 */
class HorizonServiceProvider extends HorizonApplicationServiceProvider
{
    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        parent::boot();
    }

    /**
     * Outside the local environment, only verified administrators may open
     * the Horizon dashboard (it shows job payloads and failures).
     */
    protected function gate(): void
    {
        Gate::define('viewHorizon', fn (?User $user = null) => $user !== null
            && $user->hasVerifiedEmail()
            && $user->hasPermission(Permission::ManageSettings));
    }
}
