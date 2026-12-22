<?php

namespace App\Models;

use App\Enums\ReportReason;
use App\Enums\ReportStatus;
use App\Models\Concerns\HasSingleTarget;
use Database\Factories\ReportFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A user's report about one consultation, comment OR reply. The original
 * report text is kept; reviewers add status, reviewer and resolution note.
 */
class Report extends Model
{
    /** @use HasFactory<ReportFactory> */
    use HasFactory, HasSingleTarget;

    /**
     * user_id, status and review fields are set explicitly.
     *
     * @var list<string>
     */
    protected $fillable = ['consultation_id', 'comment_id', 'comment_reply_id', 'reason', 'description'];

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'pending',
    ];

    /**
     * @return list<string>
     */
    public static function targetColumns(): array
    {
        return ['consultation_id', 'comment_id', 'comment_reply_id'];
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'reason' => ReportReason::class,
            'status' => ReportStatus::class,
            'reviewed_at' => 'datetime',
        ];
    }

    /**
     * The user who submitted the report.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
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
     * @return BelongsTo<CommentReply, $this>
     */
    public function commentReply(): BelongsTo
    {
        return $this->belongsTo(CommentReply::class);
    }

    /**
     * Reports that still need a moderator.
     *
     * @param  Builder<self>  $query
     */
    public function scopeOpen(Builder $query): void
    {
        $query->whereIn('status', [ReportStatus::Pending, ReportStatus::UnderReview]);
    }
}
