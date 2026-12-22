<?php

namespace App\Models;

use App\Enums\SentimentLabel;
use Database\Factories\SentimentResultFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A stored AI classification. Each analysis run adds rows; earlier runs are
 * kept so results can be compared across model versions.
 */
class SentimentResult extends Model
{
    /** @use HasFactory<SentimentResultFactory> */
    use HasFactory;

    /**
     * comment_id is set through the comment relation.
     *
     * @var list<string>
     */
    protected $fillable = ['ai_analysis_id', 'sentiment_label', 'confidence_score', 'model_name', 'analyzed_at'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sentiment_label' => SentimentLabel::class,
            'confidence_score' => 'float',
            'analyzed_at' => 'datetime',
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
     * @return BelongsTo<AIAnalysis, $this>
     */
    public function aiAnalysis(): BelongsTo
    {
        return $this->belongsTo(AIAnalysis::class, 'ai_analysis_id');
    }
}
