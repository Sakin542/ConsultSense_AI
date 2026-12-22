<?php

namespace App\Models;

use App\Enums\AnalysisStatus;
use App\Enums\AnalysisType;
use Database\Factories\AIAnalysisFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * One AI processing job for a comment: lifecycle, model metadata and timing.
 * Classification results are stored in SentimentResult / EmotionResult.
 * Never put API keys or credentials in request_metadata.
 */
class AIAnalysis extends Model
{
    /** @use HasFactory<AIAnalysisFactory> */
    use HasFactory;

    protected $table = 'ai_analyses';

    /**
     * comment_id is set through $comment->aiAnalyses()->create().
     *
     * @var list<string>
     */
    protected $fillable = [
        'analysis_type',
        'status',
        'model_name',
        'model_version',
        'language',
        'input_hash',
        'request_metadata',
        'result_metadata',
        'error_message',
        'started_at',
        'completed_at',
        'processing_time_ms',
    ];

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'pending',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'analysis_type' => AnalysisType::class,
            'status' => AnalysisStatus::class,
            'request_metadata' => 'array',
            'result_metadata' => 'array',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
            'processing_time_ms' => 'integer',
        ];
    }

    /**
     * Fingerprint used to detect duplicate analysis requests for the same text.
     */
    public static function hashInput(string $text, AnalysisType $type, ?string $modelName = null): string
    {
        return hash('sha256', $type->value.'|'.($modelName ?? '').'|'.trim($text));
    }

    /**
     * @return BelongsTo<Comment, $this>
     */
    public function comment(): BelongsTo
    {
        return $this->belongsTo(Comment::class);
    }

    /**
     * @return HasMany<SentimentResult, $this>
     */
    public function sentimentResults(): HasMany
    {
        return $this->hasMany(SentimentResult::class, 'ai_analysis_id');
    }

    /**
     * @return HasMany<EmotionResult, $this>
     */
    public function emotionResults(): HasMany
    {
        return $this->hasMany(EmotionResult::class, 'ai_analysis_id');
    }

    /**
     * @param  Builder<self>  $query
     */
    public function scopeWithStatus(Builder $query, AnalysisStatus $status): void
    {
        $query->where('status', $status);
    }
}
