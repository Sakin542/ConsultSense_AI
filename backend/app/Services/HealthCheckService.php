<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Probes the services the API depends on. Results are deliberately
 * coarse ("up" / "down") so nothing about the infrastructure leaks.
 * Redis and the FastAPI AI service can be added here later.
 */
class HealthCheckService
{
    /**
     * @return array<string, string>
     */
    public function services(): array
    {
        return [
            'database' => $this->database(),
        ];
    }

    /**
     * @param  array<string, string>  $services
     */
    public function isHealthy(array $services): bool
    {
        return ! in_array('down', $services, true);
    }

    private function database(): string
    {
        try {
            DB::connection()->getPdo();
            DB::select('select 1');

            return 'up';
        } catch (Throwable $e) {
            Log::error('Health check: database unreachable.', ['exception' => $e]);

            return 'down';
        }
    }
}
