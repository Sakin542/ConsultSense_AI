<?php

namespace App\Models;

use App\Enums\SuggestionSource;
use App\Enums\SuggestionStatus;
use Database\Factories\SuggestionFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A proposal for a consultation. Check source before displaying: AI-detected
 * suggestions are summaries of feedback, not something a citizen wrote.
 */
class Suggestion extends Model
{
    /** @use HasFactory<SuggestionFactory> */
    use HasFactory;

    /**
     * status is changed by reviewers, never from submission input.
     *
     * @var list<string>
     */
    protected $fillable = ['title', 'content', 'source', 'confidence_score'];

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
            'source' => SuggestionSource::class,
            'status' => SuggestionStatus::class,
            'confidence_score' => 'float',
        ];
    }

    public function isAiDetected(): bool
    {
        return $this->source === SuggestionSource::AiDetected;
    }

    /**
     * @return BelongsTo<Consultation, $this>
     */
    public function consultation(): BelongsTo
    {
        return $this->belongsTo(Consultation::class);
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
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @param  Builder<self>  $query
     */
    public function scopeFromSource(Builder $query, SuggestionSource $source): void
    {
        $query->where('source', $source);
    }

    /**
     * @param  Builder<self>  $query
     */
    public function scopeAwaitingReview(Builder $query): void
    {
        $query->where('status', SuggestionStatus::Pending);
    }
}
