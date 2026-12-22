<?php

namespace App\Models;

use App\Enums\ModerationAction;
use App\Enums\ModerationSource;
use App\Enums\ModerationStatus;
use App\Models\Concerns\HasSingleTarget;
use Database\Factories\ModerationFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Moderation history for one comment OR one reply. AI flags are stored with
 * moderation_source=ai and status=pending_review; only a human decision
 * (status confirmed / dismissed) changes what citizens see.
 */
class Moderation extends Model
{
    /** @use HasFactory<ModerationFactory> */
    use HasFactory, HasSingleTarget;

    /**
     * moderator_id is set explicitly from the authenticated user.
     *
     * @var list<string>
     */
    protected $fillable = ['comment_id', 'comment_reply_id', 'action', 'reason', 'moderation_source', 'status', 'reviewed_at'];

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'moderation_source' => 'human',
        'status' => 'pending_review',
    ];

    /**
     * @return list<string>
     */
    public static function targetColumns(): array
    {
        return ['comment_id', 'comment_reply_id'];
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'action' => ModerationAction::class,
            'moderation_source' => ModerationSource::class,
            'status' => ModerationStatus::class,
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
     * @return BelongsTo<CommentReply, $this>
     */
    public function commentReply(): BelongsTo
    {
        return $this->belongsTo(CommentReply::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function moderator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'moderator_id');
    }

    /**
     * @param  Builder<self>  $query
     */
    public function scopePendingReview(Builder $query): void
    {
        $query->where('status', ModerationStatus::PendingReview);
    }
}
