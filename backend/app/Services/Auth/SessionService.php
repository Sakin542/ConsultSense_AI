<?php

namespace App\Services\Auth;

use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Ends a user's sessions on other devices after a security-relevant change
 * (password reset or change). Works with the database session driver; with
 * other drivers Sanctum's AuthenticateSession middleware still logs out
 * sessions whose stored password hash no longer matches.
 */
class SessionService
{
    public function revokeAll(User $user): void
    {
        $this->revokeExcept($user, null);
    }

    public function revokeOthers(User $user, string $currentSessionId): void
    {
        $this->revokeExcept($user, $currentSessionId);
    }

    private function revokeExcept(User $user, ?string $keepSessionId): void
    {
        if (config('session.driver') === 'database') {
            DB::connection(config('session.connection'))
                ->table(config('session.table', 'sessions'))
                ->where('user_id', $user->getKey())
                ->when($keepSessionId, fn ($query) => $query->where('id', '!=', $keepSessionId))
                ->delete();
        }

        $user->tokens()->delete();
    }
}
