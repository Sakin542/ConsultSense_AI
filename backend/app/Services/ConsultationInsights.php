<?php

namespace App\Services;

use App\Models\Comment;
use App\Models\Consultation;
use Illuminate\Support\Facades\Cache;

/**
 * Consensus, contradictions and grouped concerns for one consultation, from the AI service.
 */
class ConsultationInsights
{
    private const LIMIT = 1000;

    public function __construct(private readonly AiClient $ai) {}

    /**
     * Approved comments with their current (possibly human-corrected) labels. Newest first, at most 1,000.
     *
     * @return list<array<string, mixed>>
     */
    public function comments(Consultation $consultation): array
    {
        return $consultation->comments()->approved()->with(['insight', 'topics:id,name'])
            ->latest('id')->limit(self::LIMIT)->get()
            ->map(fn (Comment $c) => array_filter([
                'id' => $c->id,
                'text' => $c->content,
                'sentiment' => $c->insight?->sentiment->value,
                'opinion' => $c->insight?->opinion->value,
                'topics' => $c->insight ? $c->topics->pluck('name')->all() : null,
            ], fn ($value) => $value !== null))
            ->all();
    }

    /**
     * Cached until a comment or an AI result changes.
     *
     * @return array<string, mixed>|null null when there is nothing to analyse
     */
    public function for(Consultation $consultation): ?array
    {
        $state = $consultation->comments()->approved()
            ->leftJoin('comment_insights', 'comment_insights.comment_id', '=', 'comments.id')
            ->selectRaw('COUNT(*) AS total, MAX(comments.updated_at) AS comment_at, MAX(comment_insights.updated_at) AS insight_at')
            ->toBase()->first();

        if (! $state->total) {
            return null;
        }

        return Cache::remember(
            "insights:{$consultation->id}:".md5(json_encode($state)),
            now()->addDay(),
            fn () => $this->ai->insights($consultation->title, $this->comments($consultation)),
        );
    }
}
