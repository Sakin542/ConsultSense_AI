<?php

namespace App\Models;

use App\Enums\ConsultationStatus;
use App\Enums\ConsultationVisibility;
use Database\Factories\ConsultationFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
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
}
