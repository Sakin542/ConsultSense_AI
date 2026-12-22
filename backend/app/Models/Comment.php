<?php

namespace App\Models;

use App\Enums\CommentStatus;
use Database\Factories\CommentFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Citizen feedback on a consultation. user_id is always the real author;
 * is_anonymous only controls how the author is shown publicly, so API
 * resources must hide the user when it is true.
 */
class Comment extends Model
{
    /** @use HasFactory<CommentFactory> */
    use HasFactory, SoftDeletes;

    /**
     * consultation_id, user_id, status and submitted_at are set explicitly,
     * never from request input.
     *
     * @var list<string>
     */
    protected $fillable = ['content', 'language', 'is_anonymous'];

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'pending',
        'language' => 'en',
        'is_anonymous' => false,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => CommentStatus::class,
            'is_anonymous' => 'boolean',
            'submitted_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Consultation, $this>
     */
    public function consultation(): BelongsTo
    {
        return $this->belongsTo(Consultation::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Comment, $this>
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_comment_id');
    }

    /**
     * Follow-up comments (e.g. a citizen amending their feedback).
     * Conversation threads use replies().
     *
     * @return HasMany<Comment, $this>
     */
    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_comment_id');
    }

    /**
     * @return HasMany<CommentReply, $this>
     */
    public function replies(): HasMany
    {
        return $this->hasMany(CommentReply::class);
    }

    /**
     * @return HasMany<AIAnalysis, $this>
     */
    public function aiAnalyses(): HasMany
    {
        return $this->hasMany(AIAnalysis::class);
    }

    /**
     * @return HasMany<SentimentResult, $this>
     */
    public function sentimentResults(): HasMany
    {
        return $this->hasMany(SentimentResult::class);
    }

    /**
     * The most recent sentiment (history is kept in sentimentResults()).
     *
     * @return HasOne<SentimentResult, $this>
     */
    public function latestSentiment(): HasOne
    {
        return $this->hasOne(SentimentResult::class)->latestOfMany('analyzed_at');
    }

    /**
     * @return HasMany<EmotionResult, $this>
     */
    public function emotionResults(): HasMany
    {
        return $this->hasMany(EmotionResult::class);
    }

    /**
     * @return HasMany<Suggestion, $this>
     */
    public function suggestions(): HasMany
    {
        return $this->hasMany(Suggestion::class);
    }

    /**
     * @return HasMany<Moderation, $this>
     */
    public function moderations(): HasMany
    {
        return $this->hasMany(Moderation::class);
    }

    /**
     * @return HasMany<Report, $this>
     */
    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }

    /**
     * @return BelongsToMany<Topic, $this>
     */
    public function topics(): BelongsToMany
    {
        return $this->belongsToMany(Topic::class)
            ->using(CommentTopic::class)
            ->withPivot(['id', 'confidence_score', 'source'])
            ->withTimestamps();
    }

    /**
     * @return BelongsToMany<Keyword, $this>
     */
    public function keywords(): BelongsToMany
    {
        return $this->belongsToMany(Keyword::class)
            ->using(CommentKeyword::class)
            ->withPivot(['id', 'relevance_score', 'source'])
            ->withTimestamps();
    }

    /**
     * @param  Builder<self>  $query
     */
    public function scopeApproved(Builder $query): void
    {
        $query->where('status', CommentStatus::Approved);
    }

    /**
     * @param  Builder<self>  $query
     */
    public function scopePending(Builder $query): void
    {
        $query->where('status', CommentStatus::Pending);
    }
}
