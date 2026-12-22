<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;
use Symfony\Component\HttpFoundation\Response;

/**
 * Session (cookie) authentication only works for requests from a trusted
 * frontend listed in SANCTUM_STATEFUL_DOMAINS: only those get a session and
 * CSRF protection. Other clients get a clear 400 instead of a server error.
 */
class EnsureRequestFromFrontend
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! EnsureFrontendRequestsAreStateful::fromFrontend($request) || ! $request->hasSession()) {
            abort(400, 'Session authentication is only available to the ConsultSense AI web app. Send the request from an allowed frontend origin.');
        }

        return $next($request);
    }
}
