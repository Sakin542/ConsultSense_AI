<?php

namespace App\Models;

use App\Enums\EmotionLabel;
use App\Enums\OpinionLabel;
use App\Enums\SentimentLabel;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommentInsight extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = ['ai_analysis_id', 'language', 'sentiment', 'sentiment_score', 'confidence', 'emotion', 'opinion', 'priority', 'priority_score', 'is_flagged', 'needs_review', 'details', 'reviewed_by', 'reviewed_at'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sentiment' => SentimentLabel::class,
            'emotion' => EmotionLabel::class,
            'opinion' => OpinionLabel::class,
            'sentiment_score' => 'float',
            'confidence' => 'float',
            'priority_score' => 'integer',
            'is_flagged' => 'boolean',
            'needs_review' => 'boolean',
            'details' => 'array',
            'reviewed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Comment, $this>
     */
    public function comment(): BelongsTo
    {
        return $this->belongsTo(Comment::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    /**
     * @return BelongsTo<AIAnalysis, $this>
     */
    public function aiAnalysis(): BelongsTo
    {
        return $this->belongsTo(AIAnalysis::class, 'ai_analysis_id');
    }
}
