<?php

namespace App\Models;

use App\Enums\AiReportStatus;
use App\Enums\ConsultationStatus;
use App\Enums\ConsultationVisibility;
use App\Enums\Permission;
use Database\Factories\ConsultationFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Consultation extends Model
{
    /** @use HasFactory<ConsultationFactory> */
    use HasFactory, SoftDeletes;

    /**
     * created_by is never mass assignable: set it with creator()->associate().
     *
     * @var list<string>
     */
    protected $fillable = [
        'title',
        'slug',
        'description',
        'objectives',
        'organization',
        'summary',
        'policy_text',
        'image',
        'consultation_category_id',
        'start_date',
        'end_date',
        'status',
        'visibility',
    ];

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'draft',
        'visibility' => 'public',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'start_date' => 'datetime',
            'end_date' => 'datetime',
            'status' => ConsultationStatus::class,
            'visibility' => ConsultationVisibility::class,
        ];
    }

    /**
     * @return BelongsTo<ConsultationCategory, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(ConsultationCategory::class, 'consultation_category_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return HasMany<ConsultationQuestion, $this>
     */
    public function questions(): HasMany
    {
        return $this->hasMany(ConsultationQuestion::class)->orderBy('display_order');
    }

    /**
     * @return HasMany<Comment, $this>
     */
    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    /**
     * @return HasMany<Suggestion, $this>
     */
    public function suggestions(): HasMany
    {
        return $this->hasMany(Suggestion::class);
    }

    /**
     * @return HasMany<Report, $this>
     */
    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }

    /**
     * @param  Builder<self>  $query
     */
    public function scopePublished(Builder $query): void
    {
        $query->where('status', ConsultationStatus::Published);
    }

    /**
     * Published, public, and currently accepting feedback.
     *
     * @param  Builder<self>  $query
     */
    public function scopeOpenForFeedback(Builder $query): void
    {
        $query->where('status', ConsultationStatus::Published)
            ->where('visibility', ConsultationVisibility::Public)
            ->where(fn (Builder $q) => $q->whereNull('start_date')->orWhere('start_date', '<=', now()))
            ->where(fn (Builder $q) => $q->whereNull('end_date')->orWhere('end_date', '>=', now()));
    }

    /**
     * @return HasMany<ConsultationDocument, $this>
     */
    public function documents(): HasMany
    {
        return $this->hasMany(ConsultationDocument::class);
    }

    /**
     * @return HasMany<CitizenQuestion, $this>
     */
    public function citizenQuestions(): HasMany
    {
        return $this->hasMany(CitizenQuestion::class);
    }

    /**
     * @return HasMany<AiReport, $this>
     */
    public function aiReports(): HasMany
    {
        return $this->hasMany(AiReport::class);
    }

    /**
     * @return HasMany<AiAlert, $this>
     */
    public function alerts(): HasMany
    {
        return $this->hasMany(AiAlert::class);
    }

    /**
     * @return HasOne<ConsultationOutcome, $this>
     */
    public function outcome(): HasOne
    {
        return $this->hasOne(ConsultationOutcome::class);
    }

    /**
     * @return HasOne<AiReport, $this>
     */
    public function approvedReport(): HasOne
    {
        return $this->hasOne(AiReport::class)->ofMany(['id' => 'max'], fn (Builder $query) => $query->where('status', AiReportStatus::Approved));
    }

    /**
     * @return BelongsToMany<User, $this>
     */
    public function savedBy(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'saved_consultations')->withTimestamps();
    }

    /**
     * Consultations this person (or a guest) may open.
     *
     * @param  Builder<self>  $query
     */
    public function scopeVisibleTo(Builder $query, ?User $user): void
    {
        if ($user?->hasPermission(Permission::ManageConsultations)) {
            return;
        }

        $query->whereIn('status', ConsultationStatus::visible())
            ->whereIn('visibility', $user ? [ConsultationVisibility::Public, ConsultationVisibility::Registered] : [ConsultationVisibility::Public]);
    }

    public function acceptsComments(): bool
    {
        return $this->status === ConsultationStatus::Published
            && $this->visibility !== ConsultationVisibility::Private
            && ($this->start_date === null || $this->start_date->isPast())
            && ($this->end_date === null || $this->end_date->isFuture());
    }

    /** Title, summary and policy, given to the AI service as context. */
    public function aiContext(int $limit = 20000): string
    {
        return mb_substr(implode("\n\n", array_filter([$this->title, $this->summary, $this->description, $this->objectives, $this->policy_text])), 0, $limit);
    }
}
