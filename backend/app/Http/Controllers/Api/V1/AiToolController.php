<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\CommentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\AnalyzeTextRequest;
use App\Http\Requests\Api\V1\AskRequest;
use App\Http\Requests\Api\V1\TranslateRequest;
use App\Http\Resources\Api\V1\CommentResource;
use App\Models\Comment;
use App\Models\Consultation;
use App\Services\AiClient;
use App\Services\ConsultationInsights;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;

class AiToolController extends Controller
{
    public function __construct(private readonly AiClient $ai) {}

    /** POST /ai/sentiment : try the analysis on any text. Nothing is stored and no language model is used. */
    public function sentiment(AnalyzeTextRequest $request): JsonResponse
    {
        $r = $this->ai->analyze($request->validated('text'), useLlm: false);

        return ApiResponse::success([
            'sentiment' => $r['sentiment']['label'],
            'confidence' => $r['sentiment']['confidence'],
            'language' => ['code' => $r['language']['code'], 'label' => CommentResource::LANGUAGES[$r['language']['code']]],
            'opinion' => ucfirst($r['opinion']['label']),
            'emotion' => ucfirst($r['emotions'][0]['label'] ?? 'neutral'),
            'emotions' => array_map(fn (array $e) => ['name' => ucfirst($e['label']), 'score' => $e['score']], $r['emotions']),
            'keywords' => array_column($r['keywords'], 'keyword'),
            'aspects' => $r['aspects'],
            'model_version' => $r['model_version'] ?? $r['pipeline_version'],
            'explanation' => $r['explanation'],
        ]);
    }

    /** POST /consultations/{consultation}/ask : answers from published comments only, with citations. */
    public function ask(AskRequest $request, int $consultation, ConsultationInsights $insights): JsonResponse
    {
        $found = Consultation::query()->visibleTo($request->user())->findOrFail($consultation);
        $comments = $insights->comments($found);
        abort_if($comments === [], 409, 'There are no published comments to answer from yet.');

        return ApiResponse::success($this->ai->ask($found->title, $request->validated('question'), $comments));
    }

    /** POST /comments/{comment}/translate */
    public function translate(TranslateRequest $request, Comment $comment): JsonResponse
    {
        abort_unless($comment->status === CommentStatus::Approved || $request->user()->isAdmin(), 404);
        $target = $request->validated('target');

        return ApiResponse::success(Cache::remember(
            "translation:{$target}:".md5($comment->content), now()->addMonth(), fn () => $this->ai->translate($comment->content, $target),
        ));
    }
}
