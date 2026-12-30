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
use Illuminate\Support\Carbon;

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
            'consented_at' => 'datetime',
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

    /**
     * @return HasOne<CommentInsight, $this>
     */
    public function insight(): HasOne
    {
        return $this->hasOne(CommentInsight::class);
    }

    /**
     * @return HasMany<AiFeedback, $this>
     */
    public function aiFeedback(): HasMany
    {
        return $this->hasMany(AiFeedback::class);
    }

    /**
     * @return HasMany<CitizenQuestion, $this>
     */
    public function citizenQuestions(): HasMany
    {
        return $this->hasMany(CitizenQuestion::class);
    }

    /**
     * Search and filters of the administrator's comment list.
     *
     * @param  Builder<self>  $query
     * @param  array<string, mixed>  $f
     */
    public function scopeFilter(Builder $query, array $f): void
    {
        $query
            ->when($f['consultation_id'] ?? null, fn (Builder $q, $v) => $q->where('consultation_id', $v))
            ->when($f['status'] ?? null, fn (Builder $q, $v) => $q->where('comments.status', $v))
            ->when($f['from'] ?? null, fn (Builder $q, $v) => $q->where('submitted_at', '>=', Carbon::parse($v)->startOfDay()))
            ->when($f['to'] ?? null, fn (Builder $q, $v) => $q->where('submitted_at', '<=', Carbon::parse($v)->endOfDay()))
            ->when($f['topic_id'] ?? null, fn (Builder $q, $v) => $q->whereHas('topics', fn (Builder $t) => $t->whereKey($v)))
            ->when($f['reported'] ?? false, fn (Builder $q) => $q->whereHas('reports', fn (Builder $r) => $r->open()))
            ->when($f['search'] ?? null, function (Builder $q, string $v): void {
                $like = '%'.addcslashes($v, '%_\\').'%';
                $q->where(fn (Builder $w) => $w->where('content', 'like', $like)
                    ->orWhereHas('topics', fn (Builder $t) => $t->where('name', 'like', $like))
                    ->orWhereHas('consultation', fn (Builder $c) => $c->where('title', 'like', $like)));
            });

        $insight = array_filter([
            'sentiment' => $f['sentiment'] ?? null,
            'emotion' => $f['emotion'] ?? null,
            'opinion' => $f['opinion'] ?? null,
            'comment_insights.language' => $f['language'] ?? null,
            'priority' => $f['priority'] ?? null,
        ]);

        if ($insight || ($f['flagged'] ?? false) || ($f['needs_review'] ?? false)) {
            $query->whereHas('insight', fn (Builder $q) => $q->where($insight)
                ->when($f['flagged'] ?? false, fn (Builder $i) => $i->where('is_flagged', true))
                ->when($f['needs_review'] ?? false, fn (Builder $i) => $i->where('needs_review', true)->whereNull('reviewed_at')));
        }
    }
}
