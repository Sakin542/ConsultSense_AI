<?php

namespace App\Exceptions;

use App\Support\ApiResponse;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Exceptions\InvalidSignatureException;
use Illuminate\Validation\ValidationException;
use PDOException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

/**
 * Turns any exception thrown while handling an API request into the
 * standard JSON envelope. Reporting (logging) is left to Laravel, which
 * writes full details for server errors to the log before this runs.
 */
final class ApiExceptionRenderer
{
    /** @var array<int, string> */
    private const MESSAGES = [
        400 => 'Bad request.',
        401 => 'Unauthenticated.',
        403 => 'You are not authorized to perform this action.',
        404 => 'The requested resource was not found.',
        405 => 'This HTTP method is not allowed for the requested endpoint.',
        409 => 'The request conflicts with the current state of the resource.',
        413 => 'The request payload is too large.',
        415 => 'Unsupported media type.',
        419 => 'Your session has expired. Please refresh and try again.',
        422 => 'Validation failed.',
        429 => 'Too many requests. Please slow down and try again later.',
        500 => 'An unexpected error occurred.',
        503 => 'The service is temporarily unavailable. Please try again later.',
    ];

    public static function shouldRender(Request $request): bool
    {
        return $request->is('api/*') || $request->expectsJson();
    }

    public function __invoke(Throwable $e, Request $request): ?JsonResponse
    {
        if (! self::shouldRender($request)) {
            return null;
        }

        if ($e instanceof ValidationException) {
            return ApiResponse::validation($e->errors());
        }

        [$status, $headers, $message] = $this->resolve($e);

        return ApiResponse::error($message, $status, $headers, $this->debugDetails($e, $status));
    }

    /**
     * @return array{0: int, 1: array<string, string>, 2: string}
     */
    private function resolve(Throwable $e): array
    {
        return match (true) {
            $e instanceof AuthenticationException => [401, [], $this->clientMessage($e->getMessage(), 401)],
            $e instanceof InvalidSignatureException => [403, [], 'This link is invalid or has expired.'],
            $e instanceof AuthorizationException => [
                $e->hasStatus() ? $e->status() : 403, [], $this->clientMessage($e->getMessage(), 403),
            ],
            // Never echo model class names or IDs back to the client.
            $e instanceof ModelNotFoundException => [404, [], self::MESSAGES[404]],
            // A lost / refused database connection is an outage, not a bug.
            $e instanceof QueryException && $this->isConnectionFailure($e),
            $e instanceof PDOException => [503, [], self::MESSAGES[503]],
            $e instanceof HttpExceptionInterface => $this->fromHttpException($e),
            default => [500, [], self::MESSAGES[500]],
        };
    }

    /**
     * @return array{0: int, 1: array<string, string>, 2: string}
     */
    private function fromHttpException(HttpExceptionInterface $e): array
    {
        $status = $e->getStatusCode();

        // Routing messages (404/405) contain internal paths; 5xx messages may contain anything.
        $message = in_array($status, [404, 405], true) || $status >= 500
            ? $this->defaultMessage($status)
            : $this->clientMessage($e->getMessage(), $status);

        return [$status, $e->getHeaders(), $message];
    }

    /** Custom messages from abort(403, '...') etc. are deliberate and safe to show. */
    private function clientMessage(string $message, int $status): string
    {
        $generic = ['This action is unauthorized.', 'Unauthenticated.', 'Too Many Attempts.', 'Invalid signature.', ''];

        return in_array($message, $generic, true) ? $this->defaultMessage($status) : $message;
    }

    private function defaultMessage(int $status): string
    {
        return self::MESSAGES[$status]
            ?? ($status >= 500 ? self::MESSAGES[500] : 'Request could not be completed.');
    }

    private function isConnectionFailure(QueryException $e): bool
    {
        // 2002: can't connect, 2006: server gone away, 1045: access denied, 1049: unknown database
        return in_array((int) ($e->errorInfo[1] ?? 0), [2002, 2006, 1045, 1049], true)
            || str_contains($e->getMessage(), 'SQLSTATE[HY000] [2002]');
    }

    /**
     * Extra diagnostics for local development only. Never sent when
     * APP_DEBUG is off or the app runs in production.
     *
     * @return array<string, mixed>
     */
    private function debugDetails(Throwable $e, int $status): array
    {
        if ($status < 500 || ! config('app.debug') || app()->isProduction()) {
            return [];
        }

        return ['debug' => [
            'exception' => $e::class,
            'message' => $e->getMessage(),
            'file' => $e->getFile(),
            'line' => $e->getLine(),
        ]];
    }
}
