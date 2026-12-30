<?php

namespace App\Services;

use App\Enums\AnalysisStatus;
use App\Enums\AnalysisType;
use App\Enums\CommentStatus;
use App\Enums\ContentSource;
use App\Enums\ModerationAction;
use App\Enums\ModerationSource;
use App\Enums\ModerationStatus;
use App\Enums\SuggestionSource;
use App\Enums\SuggestionStatus;
use App\Models\AIAnalysis;
use App\Models\CitizenQuestion;
use App\Models\Comment;
use App\Models\Keyword;
use App\Models\Suggestion;
use App\Models\Topic;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Sends a comment to the AI service and stores everything it finds.
 */
class CommentAnalyzer
{
    private const MODEL = 'consultsense-nlp';

    public function __construct(
        private readonly AiClient $ai,
        private readonly AlertService $alerts,
        private readonly ModerationService $moderation,
    ) {}

    public function analyze(Comment $comment, bool $force = false): void
    {
        $comment->loadMissing(['consultation', 'insight']);
        $hash = AIAnalysis::hashInput($comment->content, AnalysisType::FullAnalysis, self::MODEL);

        if (! $force && $comment->insight && $comment->aiAnalyses()->withStatus(AnalysisStatus::Completed)->where('input_hash', $hash)->exists()) {
            return;
        }

        $analysis = $comment->aiAnalyses()->create([
            'analysis_type' => AnalysisType::FullAnalysis,
            'status' => AnalysisStatus::Processing,
            'model_name' => self::MODEL,
            'input_hash' => $hash,
            'started_at' => now(),
        ]);
        $started = hrtime(true);

        try {
            $result = $this->ai->analyze($comment->content, $comment->consultation->aiContext(), $this->recent($comment));
        } catch (\Throwable $e) {
            $analysis->update(['status' => AnalysisStatus::Failed, 'error_message' => $e->getMessage(), 'completed_at' => now()]);

            throw $e;
        }

        DB::transaction(function () use ($comment, $analysis, $result, $started): void {
            $current = Comment::query()->lockForUpdate()->find($comment->id);

            // Edited or deleted while the AI was reading it: the edit queued its own analysis.
            if ($current?->content !== $comment->content) {
                $analysis->update(['status' => AnalysisStatus::Failed, 'error_message' => 'The comment changed during analysis.', 'completed_at' => now()]);

                return;
            }

            $analysis->update([
                'status' => AnalysisStatus::Completed,
                'model_version' => $result['model_version'] ?? $result['pipeline_version'],
                'language' => $result['language']['code'],
                'result_metadata' => ['pipeline_version' => $result['pipeline_version'], 'sentiment_source' => $result['sentiment']['source']],
                'completed_at' => now(),
                'processing_time_ms' => intdiv(hrtime(true) - $started, 1_000_000),
            ]);
            $this->store($current, $analysis, $result);
        });
    }

    /**
     * Recent comments on the same consultation, for duplicate detection.
     *
     * @return list<array{id: int, text: string}>
     */
    private function recent(Comment $comment): array
    {
        return Comment::query()
            ->where('consultation_id', $comment->consultation_id)
            ->where('id', '<', $comment->id)
            ->latest('id')
            ->limit(200)
            ->get(['id', 'content'])
            ->map(fn (Comment $c) => ['id' => $c->id, 'text' => $c->content])
            ->all();
    }

    /**
     * @param  array<string, mixed>  $result
     */
    private function store(Comment $comment, AIAnalysis $analysis, array $result): void
    {
        $sentiment = $result['sentiment'];
        $emotion = $result['emotions'][0] ?? null;

        $comment->forceFill(['language' => $result['language']['code']])->saveQuietly();
        $comment->insight()->updateOrCreate([], [
            'ai_analysis_id' => $analysis->id,
            'language' => $result['language']['code'],
            'sentiment' => $sentiment['label'],
            'sentiment_score' => $sentiment['score'],
            'confidence' => $sentiment['confidence'],
            'emotion' => $emotion['label'] ?? null,
            'opinion' => $result['opinion']['label'],
            'priority' => $result['priority']['level'],
            'priority_score' => $result['priority']['score'],
            'is_flagged' => $result['moderation']['is_flagged'],
            'needs_review' => $result['needs_review'],
            'details' => [
                'sentences' => $sentiment['sentences'],
                'sentiment_source' => $sentiment['source'],
                'opinions' => $result['opinion']['all'],
                ...collect($result)->only(['aspects', 'emotions', 'entities', 'concerns', 'summary', 'explanation', 'contradiction', 'moderation', 'review_reasons'])->all(),
                'priority_reasons' => $result['priority']['reasons'],
            ],
            'reviewed_by' => null,
            'reviewed_at' => null,
        ]);

        $shared = ['ai_analysis_id' => $analysis->id, 'model_name' => self::MODEL, 'analyzed_at' => now()];
        $comment->sentimentResults()->create(['sentiment_label' => $sentiment['label'], 'confidence_score' => $sentiment['confidence'], ...$shared]);

        foreach ($result['emotions'] as $row) {
            $comment->emotionResults()->create(['emotion_label' => $row['label'], 'confidence_score' => $row['confidence'], ...$shared]);
        }

        $this->storeTopicsAndKeywords($comment, $result);
        $this->storeSuggestionsAndQuestions($comment, $result);
        $this->act($comment, $result);
    }

    /**
     * @param  array<string, mixed>  $result
     */
    private function storeTopicsAndKeywords(Comment $comment, array $result): void
    {
        $topics = [];
        foreach ($result['topics'] as $row) {
            $topic = Topic::query()->firstOrCreate(['slug' => Str::slug($row['name'])], ['name' => $row['name'], 'source' => ContentSource::Ai]);
            $topics[$topic->id] = ['confidence_score' => $row['confidence'], 'source' => ContentSource::Ai];
        }
        $comment->topics()->sync($topics);

        $keywords = [];
        foreach ($result['keywords'] as $row) {
            $word = mb_substr($row['keyword'], 0, 120);
            $keyword = Keyword::query()->where('normalized_keyword', Keyword::normalize($word))->where('language', $comment->language)->first()
                ?? Keyword::query()->create(['keyword' => $word, 'language' => $comment->language, 'source' => ContentSource::Ai]);
            $keywords[$keyword->id] = ['relevance_score' => $row['relevance'], 'source' => ContentSource::Ai];
        }
        $comment->keywords()->sync($keywords);
    }

    /**
     * Replaces what an earlier analysis found, except items a person already handled.
     *
     * @param  array<string, mixed>  $result
     */
    private function storeSuggestionsAndQuestions(Comment $comment, array $result): void
    {
        $comment->suggestions()->where('source', SuggestionSource::AiDetected)->where('status', SuggestionStatus::Pending)->delete();
        foreach (array_diff($result['suggestions'], $comment->suggestions()->pluck('content')->all()) as $text) {
            $suggestion = new Suggestion(['content' => $text, 'source' => SuggestionSource::AiDetected]);
            $suggestion->forceFill(['consultation_id' => $comment->consultation_id, 'comment_id' => $comment->id, 'user_id' => $comment->user_id])->save();
        }

        $comment->citizenQuestions()->where('status', 'open')->delete();
        foreach (array_diff($result['questions'], $comment->citizenQuestions()->pluck('content')->all()) as $text) {
            CitizenQuestion::query()->create(['consultation_id' => $comment->consultation_id, 'comment_id' => $comment->id, 'content' => $text]);
        }
    }

    /**
     * Flags for a moderator, publishes clean comments when that is switched on, and raises alerts.
     * The AI never rejects or hides anything.
     *
     * @param  array<string, mixed>  $result
     */
    private function act(Comment $comment, array $result): void
    {
        $comment->moderations()->pendingReview()->where('moderation_source', ModerationSource::Ai)->delete();

        if ($result['moderation']['is_flagged']) {
            $comment->moderations()->create([
                'action' => ModerationAction::Flag,
                'moderation_source' => ModerationSource::Ai,
                'status' => ModerationStatus::PendingReview,
                'reason' => collect($result['moderation']['flags'])->map(fn (array $f) => ucfirst($f['type']).': '.$f['evidence'])->implode('; '),
            ]);
        } elseif (config('consultsense.auto_approve') && $comment->status === CommentStatus::Pending) {
            $this->moderation->autoApprove($comment);
        }

        if (in_array($result['priority']['level'], ['high', 'critical'], true)) {
            $this->alerts->raise([
                'consultation_id' => $comment->consultation_id,
                'comment_id' => $comment->id,
                'type' => 'high_priority_comment',
                'severity' => $result['priority']['level'] === 'critical' ? 'critical' : 'serious',
                'title' => ucfirst($result['priority']['level']).'-priority comment',
                'detail' => implode('; ', $result['priority']['reasons']),
                'fingerprint' => "comment:{$comment->id}",
            ]);
        }
    }
}
