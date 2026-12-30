<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\ContentSource;
use App\Enums\ModerationAction;
use App\Enums\ReportStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Admin\FilterCommentsRequest;
use App\Http\Requests\Api\V1\Admin\ListByStatusRequest;
use App\Http\Requests\Api\V1\Admin\ModerateRequest;
use App\Http\Requests\Api\V1\Admin\ResolveReportRequest;
use App\Http\Requests\Api\V1\Admin\ReviewPredictionRequest;
use App\Http\Resources\Api\V1\Admin\AdminCommentResource;
use App\Http\Resources\Api\V1\ReplyResource;
use App\Jobs\AnalyzeComment;
use App\Models\Comment;
use App\Models\CommentReply;
use App\Models\Report;
use App\Services\AiClient;
use App\Services\AuditLogger;
use App\Services\CommentExporter;
use App\Services\ModerationService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CommentController extends Controller
{
    /** GET /admin/comments : search, moderation queue and AI review queue in one list. */
    public function index(FilterCommentsRequest $request): JsonResponse
    {
        $page = Comment::query()->filter($request->validated())
            ->with(['user', 'consultation', 'insight', 'topics:id,name', 'moderations' => fn ($q) => $q->latest('id'), 'reports' => fn ($q) => $q->open()])
            ->when($request->validated('sort') === 'priority', fn ($q) => $q->orderByDesc(
                DB::table('comment_insights')->select('priority_score')->whereColumn('comment_id', 'comments.id')
            ))
            ->latest('comments.id')->paginate($request->integer('per_page', 20));

        return ApiResponse::page($page, 'comments', AdminCommentResource::class);
    }

    /** POST /admin/comments/{comment}/moderate */
    public function moderate(ModerateRequest $request, Comment $comment, ModerationService $moderation): JsonResponse
    {
        $moderation->decide($comment, ModerationAction::from($request->validated('action')), $request->user(), $request->validated('reason'));

        return ApiResponse::success(['status' => $comment->status->value], 'Decision saved.');
    }

    /** GET /admin/replies : replies that wait for a moderator. */
    public function replies(ListByStatusRequest $request): JsonResponse
    {
        $page = CommentReply::query()->where('status', $request->validated('status') ?? 'pending')->whereHas('comment')
            ->with(['user', 'comment'])->oldest('id')->paginate($request->integer('per_page', 20));

        return ApiResponse::page($page, 'replies', ReplyResource::class);
    }

    /** POST /admin/replies/{reply}/moderate */
    public function moderateReply(ModerateRequest $request, CommentReply $reply, ModerationService $moderation): JsonResponse
    {
        $moderation->decide($reply, ModerationAction::from($request->validated('action')), $request->user(), $request->validated('reason'));

        return ApiResponse::success(['status' => $reply->status->value], 'Decision saved.');
    }

    /** PATCH /admin/reports/{report} : settles a citizen's report about a comment. */
    public function resolveReport(ResolveReportRequest $request, Report $report, AuditLogger $audit): JsonResponse
    {
        $status = ReportStatus::from($request->validated('status'));
        $report->forceFill(['status' => $status, 'resolution_note' => $request->validated('note'), 'reviewed_by' => $request->user()->id, 'reviewed_at' => now()])->save();
        $audit->log('report.'.$status->value, $report, description: $request->validated('note'));

        return ApiResponse::success(message: 'Report updated.');
    }

    /** POST /admin/comments/{comment}/ai-review : confirms or corrects the AI. The original label is kept as feedback. */
    public function review(ReviewPredictionRequest $request, Comment $comment, AuditLogger $audit): JsonResponse
    {
        $insight = $comment->insight()->firstOrFail();
        $before = $insight->only(['sentiment', 'emotion', 'opinion']);

        DB::transaction(function () use ($request, $comment, $insight, $before, $audit): void {
            $final = [
                'sentiment' => $request->validated('sentiment'),
                'emotion' => $request->has('emotion') ? $request->validated('emotion') : $insight->emotion,
                'opinion' => $request->validated('opinion') ?? $insight->opinion,
            ];
            // The first review compares with the AI; a second one must not record a person's label as the AI's.
            $predicted = $insight->reviewed_at ? $comment->aiFeedback()->oldest('id')->value('predicted_sentiment') : $insight->sentiment;
            $comment->aiFeedback()->create([
                ...$final, 'user_id' => $request->user()->id, 'predicted_sentiment' => $predicted ?? $insight->sentiment,
                'note' => $request->validated('note'), 'model_version' => $insight->aiAnalysis?->model_version,
            ]);
            $insight->update([...$final, 'needs_review' => false, 'reviewed_by' => $request->user()->id, 'reviewed_at' => now()]);

            if ($request->has('topic_ids')) {
                $comment->topics()->sync(collect($request->validated('topic_ids'))->mapWithKeys(fn (int $id) => [$id => ['source' => ContentSource::Manual, 'confidence_score' => 1]]));
            }
            $audit->log('ai.reviewed', $comment, oldValues: $before, newValues: $final);
        });

        return ApiResponse::success(message: 'Review saved.');
    }

    /** POST /admin/comments/{comment}/reanalyze */
    public function reanalyze(Comment $comment): JsonResponse
    {
        AnalyzeComment::dispatch($comment, force: true);

        return ApiResponse::success(message: 'Analysis queued.', status: 202);
    }

    /** POST /admin/comments/{comment}/draft-reply : a draft to edit. Nothing is published. */
    public function draftReply(Comment $comment, AiClient $ai): JsonResponse
    {
        return ApiResponse::success($ai->draftReply($comment->content, $comment->consultation()->firstOrFail()->aiContext()));
    }

    /** GET /admin/comments/export?format=csv|json plus the list's filters */
    public function export(FilterCommentsRequest $request, CommentExporter $exporter, AuditLogger $audit): StreamedResponse
    {
        $format = $request->validated('format') ?? 'csv';
        $filters = $request->safe()->except(['page', 'per_page', 'sort', 'format']);
        $audit->log('comments.exported', description: strtoupper($format), newValues: $filters);

        return response()->streamDownload(
            fn () => $exporter->write(Comment::query()->filter($filters), $format, fopen('php://output', 'w')),
            'comments-'.now()->format('Y-m-d-His').".{$format}",
            ['Content-Type' => $format === 'json' ? 'application/json' : 'text/csv; charset=UTF-8'],
        );
    }
}
