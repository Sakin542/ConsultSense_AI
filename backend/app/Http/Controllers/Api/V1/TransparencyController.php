<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\CommentResource;
use App\Models\Comment;
use App\Models\Consultation;
use App\Models\ConsultationOutcome;
use App\Models\Suggestion;
use App\Services\AnalyticsService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;

class TransparencyController extends Controller
{
    /** GET /transparency : public totals, themes and outcomes. */
    public function index(AnalyticsService $analytics): JsonResponse
    {
        $visible = Consultation::query()->visibleTo(null)->select('id');

        return ApiResponse::success([
            ...collect($analytics->overview(['public' => true]))->only(['kpis', 'sentimentSplit', 'topics', 'concerns', 'languages'])->all(),
            'suggestions' => Suggestion::query()->where('status', 'accepted')->whereIn('consultation_id', $visible)->latest('id')->limit(10)->pluck('content'),
            'outcomes' => ConsultationOutcome::query()->whereNotNull('published_at')->whereIn('consultation_id', $visible)->with('consultation:id,title')->latest('published_at')->limit(20)->get()
                ->map(fn (ConsultationOutcome $o) => [
                    'consultationId' => $o->consultation_id, 'title' => $o->consultation->title, 'publishedAt' => $o->published_at->toDateString(),
                    'summary' => $o->summary, 'changes' => $o->policy_changes,
                ]),
        ]);
    }

    /** GET /live : figures and latest published comments for the home page. */
    public function live(): JsonResponse
    {
        return ApiResponse::success(Cache::remember('live', 10, function () {
            $comments = Comment::query()->approved()->whereIn('consultation_id', Consultation::query()->visibleTo(null)->select('id'))
                ->whereHas('insight')->with(['user', 'insight', 'consultation'])->latest('submitted_at')->limit(12)->get();

            return ['comments' => array_map(fn (array $c) => [...$c, 'mine' => false], CommentResource::collection($comments)->resolve())];
        }));
    }
}
