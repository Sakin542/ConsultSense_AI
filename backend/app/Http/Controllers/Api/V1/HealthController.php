<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\HealthCheckService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class HealthController extends Controller
{
    public function __invoke(HealthCheckService $health): JsonResponse
    {
        $services = $health->services();
        $healthy = $health->isHealthy($services);

        $data = [
            'status' => $healthy ? 'healthy' : 'degraded',
            'api_version' => config('api.version'),
            'services' => $services,
            'timestamp' => now()->toIso8601String(),
        ];

        return $healthy
            ? ApiResponse::success($data, 'API is working successfully.')
            : ApiResponse::error('One or more services are unavailable.', 503, data: $data);
    }
}
