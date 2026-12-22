<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use Closure;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Route middleware: `role:admin` or `role:admin,user`.
 * Use it to fence whole route groups; use `can:<permission>` for single actions.
 */
class EnsureUserHasRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $allowed = array_map(fn (string $role) => UserRole::from($role), $roles);

        if (! in_array($request->user()?->role?->name, $allowed, true)) {
            throw new AuthorizationException;
        }

        return $next($request);
    }
}
