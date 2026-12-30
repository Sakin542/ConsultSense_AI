<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AiReportStatus;
use App\Enums\SuggestionStatus;
use App\Exceptions\AiServiceException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Admin\AnswerQuestionRequest;
use App\Http\Requests\Api\V1\Admin\ListByStatusRequest;
use App\Http\Requests\Api\V1\Admin\ReviewAiReportRequest;
use App\Http\Requests\Api\V1\Admin\ReviewSuggestionRequest;
use App\Jobs\GenerateAiReport;
use App\Models\AiAlert;
use App\Models\AiFeedback;
use App\Models\AiReport;
use App\Models\CitizenQuestion;
use App\Models\Consultation;
use App\Models\Suggestion;
use App\Notifications\SystemNotification;
use App\Services\AiClient;
use App\Services\AuditLogger;
use App\Services\ConsultationInsights;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InsightController extends Controller
{
    /** GET /admin/consultations/{consultation}/insights */
    public function show(Consultation $consultation, ConsultationInsights $insights): JsonResponse
    {
        return ApiResponse::success(['insights' => $insights->for($consultation)]);
    }

    /** GET /admin/consultations/{consultation}/ai-reports */
    public function reports(Consultation $consultation): JsonResponse
    {
        return ApiResponse::success([
            'reports' => $consultation->aiReports()->latest('id')->limit(20)->get(['id', 'status', 'generated_by', 'comment_count', 'content', 'created_at', 'reviewed_at']),
        ]);
    }

    /** POST /admin/consultations/{consultation}/ai-reports */
    public function generate(Request $request, Consultation $consultation): JsonResponse
    {
        abort_unless($consultation->comments()->approved()->exists(), 409, 'There are no approved comments to report on.');
        abort_if($consultation->aiReports()->whereIn('status', [AiReportStatus::Generating, AiReportStatus::AwaitingReview])->exists(), 409, 'Decide on the current draft before you start another one.');

        $report = $consultation->aiReports()->create(['created_by' => $request->user()->id, 'status' => AiReportStatus::Generating]);
        GenerateAiReport::dispatch($report);

        return ApiResponse::success(['id' => $report->id], 'The report is being prepared.', 202);
    }

    /** POST /admin/ai-reports/{report}/review : approving makes the report public. */
    public function reviewReport(ReviewAiReportRequest $request, AiReport $report, AiClient $ai, AuditLogger $audit): JsonResponse
    {
        abort_unless($report->status === AiReportStatus::AwaitingReview, 409, 'This report is not waiting for review.');
        $approved = $request->boolean('approved');
        $edits = array_filter($request->safe()->only(['executive_summary', 'public_opinion']));

        try {
            $content = $ai->reviewReport($report->run_id, $approved, $edits)['report'];
        } catch (AiServiceException $e) {
            // The paused run is gone (a new AI server, for example). The saved draft is enough to finish.
            if ($e->reason !== 'ai_error_404') {
                throw $e;
            }
            $content = [...$report->content, ...$edits, 'human_edited' => (bool) $edits];
        }

        $report->update([
            'status' => $approved ? AiReportStatus::Approved : AiReportStatus::Rejected,
            'content' => $approved ? $content : $report->content,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);
        $audit->log($approved ? 'ai_report.approved' : 'ai_report.rejected', $report, newValues: $edits);

        return ApiResponse::success(message: $approved ? 'Report approved and published.' : 'Report rejected.');
    }

    /** GET /admin/questions?status=&consultation_id= */
    public function questions(ListByStatusRequest $request): JsonResponse
    {
        $page = CitizenQuestion::query()->with('consultation:id,title')
            ->when($request->validated('status'), fn ($q, $v) => $q->where('status', $v))
            ->when($request->validated('consultation_id'), fn ($q, $v) => $q->where('consultation_id', $v))
            ->latest('id')->paginate($request->integer('per_page', 20));

        return ApiResponse::page($page, 'questions');
    }

    /** POST /admin/questions/{question}/answer : also answers identical open questions of the same consultation. */
    public function answer(AnswerQuestionRequest $request, CitizenQuestion $question, AuditLogger $audit): JsonResponse
    {
        $same = CitizenQuestion::query()->where('consultation_id', $question->consultation_id)->where('content', $question->content)
            ->where(fn ($q) => $q->where('status', 'open')->orWhere('id', $question->id))->with('comment.user')->get();

        foreach ($same as $item) {
            $item->update(['status' => 'answered', 'answer' => $request->validated('answer'), 'answered_by' => $request->user()->id, 'answered_at' => now()]);
            $item->comment?->user->notify(new SystemNotification('question_answered', 'Your question was answered', mb_strimwidth($request->validated('answer'), 0, 160, '…'), "/consultations/{$item->consultation_id}"));
        }
        $audit->log('question.answered', $question);

        return ApiResponse::success(['answered' => $same->count()], 'Answer published.');
    }

    /** GET /admin/suggestions?status=&consultation_id= */
    public function suggestions(ListByStatusRequest $request): JsonResponse
    {
        $page = Suggestion::query()->with('consultation:id,title')
            ->when($request->validated('status'), fn ($q, $v) => $q->where('status', $v))
            ->when($request->validated('consultation_id'), fn ($q, $v) => $q->where('consultation_id', $v))
            ->latest('id')->paginate($request->integer('per_page', 20), ['id', 'consultation_id', 'comment_id', 'title', 'content', 'source', 'status', 'created_at']);

        return ApiResponse::page($page, 'suggestions');
    }

    /** PATCH /admin/suggestions/{suggestion} */
    public function reviewSuggestion(ReviewSuggestionRequest $request, Suggestion $suggestion, AuditLogger $audit): JsonResponse
    {
        $old = $suggestion->status;
        $suggestion->status = SuggestionStatus::from($request->validated('status'));
        $suggestion->save();
        $audit->log('suggestion.reviewed', $suggestion, oldValues: ['status' => $old->value], newValues: ['status' => $suggestion->status->value]);

        return ApiResponse::success(message: 'Suggestion updated.');
    }

    /** GET /admin/alerts?status=open */
    public function alerts(ListByStatusRequest $request): JsonResponse
    {
        $page = AiAlert::query()->with('consultation:id,title')
            ->when($request->validated('status') === 'open', fn ($q) => $q->whereNull('acknowledged_at'))
            ->latest('id')->paginate($request->integer('per_page', 20), ['id', 'consultation_id', 'comment_id', 'type', 'severity', 'title', 'detail', 'acknowledged_at', 'created_at']);

        return ApiResponse::page($page, 'alerts');
    }

    /** POST /admin/alerts/{alert}/acknowledge */
    public function acknowledge(Request $request, AiAlert $alert): JsonResponse
    {
        $alert->update(['acknowledged_by' => $request->user()->id, 'acknowledged_at' => now()]);

        return ApiResponse::success(message: 'Alert acknowledged.');
    }

    /** GET /admin/models : cross-validated scores, and how often reviewers agreed with the AI on real comments. */
    public function models(AiClient $ai): JsonResponse
    {
        $feedback = AiFeedback::query()->with('comment:id,language,consultation_id')->get();
        $agreement = fn ($rows) => ['reviewed' => $rows->count(), 'agreed' => $rows->filter(fn (AiFeedback $f) => $f->predicted_sentiment === $f->sentiment)->count()];

        return ApiResponse::success([
            ...$ai->models(),
            'human' => [
                ...$agreement($feedback),
                'byLanguage' => $feedback->filter(fn (AiFeedback $f) => $f->comment !== null)->groupBy(fn (AiFeedback $f) => $f->comment->language)->map($agreement),
            ],
        ]);
    }

    /** POST /admin/models/retrain : adds every reviewer label to the training data. */
    public function retrain(AiClient $ai, AuditLogger $audit): JsonResponse
    {
        $rows = AiFeedback::query()->whereHas('comment')->with('comment:id,content')->oldest('id')->get()
            ->map(fn (AiFeedback $f) => ['text' => $f->comment->content, 'label' => $f->sentiment->value])->all();
        $result = $ai->retrain($rows);
        $audit->log('ai.retrained', description: $result['version'], newValues: ['corrections' => count($rows)]);

        return ApiResponse::success($result, 'The model was retrained.');
    }
}
