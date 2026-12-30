<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AnalysisStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Admin\AnalyticsRequest;
use App\Http\Requests\Api\V1\Admin\ListByStatusRequest;
use App\Models\AIAnalysis;
use App\Models\AuditLog;
use App\Models\Topic;
use App\Services\AnalyticsService;
use App\Services\HealthCheckService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;

class AnalyticsController extends Controller
{
    public function __construct(private readonly AnalyticsService $analytics) {}

    /** GET /admin/analytics */
    public function index(AnalyticsRequest $request): JsonResponse
    {
        return ApiResponse::success($this->analytics->admin($this->filters($request)), 'Analytics retrieved.');
    }

    /** GET /admin/analytics/details : aspects, people, places and engagement. */
    public function details(AnalyticsRequest $request): JsonResponse
    {
        $filters = $this->filters($request);

        return ApiResponse::success([
            'trend' => $this->analytics->trend($filters, $request->validated('period') ?? 'week', 12),
            'aspects' => $this->analytics->aspects($filters),
            'entities' => $this->analytics->entities($filters),
            'topicPairs' => $this->analytics->topicPairs($filters),
            'stakeholders' => $this->analytics->groups($filters, 'stakeholder'),
            'districts' => $this->analytics->groups($filters, 'district'),
            'divisions' => $this->analytics->groups($filters, 'division'),
            'engagement' => $this->analytics->engagement($filters),
        ]);
    }

    /** GET /admin/analytics/compare?ids[]=1&ids[]=2 */
    public function compare(AnalyticsRequest $request): JsonResponse
    {
        return ApiResponse::success(['consultations' => $this->analytics->compare($request->validated('ids') ?? [])]);
    }

    /** GET /admin/topics */
    public function topics(): JsonResponse
    {
        return ApiResponse::success(['topics' => Topic::query()->orderBy('name')->get(['id', 'name'])]);
    }

    /** GET /admin/audit-logs?action= */
    public function auditLogs(ListByStatusRequest $request): JsonResponse
    {
        $page = AuditLog::query()->with('user:id,name')
            ->when($request->validated('action'), fn ($q, $v) => $q->where('action', 'like', addcslashes($v, '%_\\').'%'))
            ->latest('id')->paginate($request->integer('per_page', 50))
            ->through(fn (AuditLog $l) => [
                'id' => $l->id, 'action' => $l->action, 'user' => $l->user?->name, 'entity' => $l->entity_type ? class_basename($l->entity_type)." #{$l->entity_id}" : null,
                'description' => $l->description, 'old' => $l->old_values, 'new' => $l->new_values, 'at' => $l->created_at->toIso8601String(),
            ]);

        return ApiResponse::page($page, 'logs');
    }

    /** GET /admin/system : services, queues and AI processing. */
    public function system(HealthCheckService $health): JsonResponse
    {
        $since = now()->subDay();
        $runs = AIAnalysis::query()->where('created_at', '>=', $since);

        return ApiResponse::success([
            'services' => $health->details(),
            'queues' => rescue(fn () => ['default' => Queue::size('default'), 'ai' => Queue::size('ai')], null, false),
            'failedJobs' => DB::table('failed_jobs')->count(),
            'ai24h' => [
                'completed' => (clone $runs)->withStatus(AnalysisStatus::Completed)->count(),
                'failed' => (clone $runs)->withStatus(AnalysisStatus::Failed)->count(),
                'averageMs' => (int) (clone $runs)->avg('processing_time_ms'),
            ],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function filters(AnalyticsRequest $request): array
    {
        return array_filter($request->safe()->only(['consultation_id', 'category_id', 'topic', 'language', 'from', 'to']));
    }
}
