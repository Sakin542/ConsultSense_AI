<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;

/**
 * Builds the standard JSON envelope used by every API response.
 *
 *   success: { "success": true,  "message": "...", "data": {...} }
 *   failure: { "success": false, "message": "...", "data": null }
 *   invalid: { "success": false, "message": "Validation failed.", "errors": {...} }
 */
final class ApiResponse
{
    public static function success(
        mixed $data = null,
        string $message = 'Request completed successfully.',
        int $status = 200,
        array $headers = [],
    ): JsonResponse {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
        ], $status, $headers);
    }

    public static function created(mixed $data = null, string $message = 'Resource created successfully.'): JsonResponse
    {
        return self::success($data, $message, 201);
    }

    public static function error(
        string $message = 'Request could not be completed.',
        int $status = 400,
        array $headers = [],
        array $extra = [],
        mixed $data = null,
    ): JsonResponse {
        return response()->json([
            'success' => false,
            'message' => $message,
            'data' => $data,
            ...$extra,
        ], $status, $headers);
    }

    /**
     * @param  array<string, array<int, string>>  $errors
     */
    public static function validation(array $errors, string $message = 'Validation failed.'): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $message,
            'errors' => $errors,
        ], 422);
    }
}
