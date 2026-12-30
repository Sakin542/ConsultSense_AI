<?php

namespace App\Services;

use App\Enums\CommentStatus;
use App\Enums\ModerationAction;
use App\Enums\ModerationSource;
use App\Enums\ModerationStatus;
use App\Models\Comment;
use App\Models\CommentReply;
use App\Models\Moderation;
use App\Models\User;
use App\Notifications\SystemNotification;
use Illuminate\Support\Facades\DB;

class ModerationService
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function decide(Comment|CommentReply $content, ModerationAction $action, User $moderator, ?string $reason = null): void
    {
        $status = match ($action) {
            ModerationAction::Approve, ModerationAction::Restore => CommentStatus::Approved,
            ModerationAction::Reject => CommentStatus::Rejected,
            ModerationAction::Hide => CommentStatus::Hidden,
            ModerationAction::Flag => $content->status,
        };

        DB::transaction(function () use ($content, $action, $moderator, $reason, $status): void {
            $old = $content->status;

            // The decision also settles whatever the AI flagged.
            $content->moderations()->pendingReview()->update([
                'status' => $status === CommentStatus::Approved ? ModerationStatus::Dismissed : ModerationStatus::Confirmed,
                'moderator_id' => $moderator->id,
                'reviewed_at' => now(),
            ]);

            $record = new Moderation(['action' => $action, 'reason' => $reason, 'moderation_source' => ModerationSource::Human]);
            $record->forceFill([
                $content instanceof Comment ? 'comment_id' : 'comment_reply_id' => $content->id,
                'moderator_id' => $moderator->id,
                'status' => $action === ModerationAction::Flag ? ModerationStatus::PendingReview : ModerationStatus::Confirmed,
                'reviewed_at' => $action === ModerationAction::Flag ? null : now(),
            ])->save();

            $content->status = $status;
            $content->save();

            $this->audit->log("comment.{$action->value}", $content, $moderator, $reason, ['status' => $old->value], ['status' => $status->value]);

            if ($status !== $old) {
                $this->notifyAuthor($content, $status, $reason);
            }
        });
    }

    /** Publishes a comment the AI found nothing wrong with (COMMENTS_AUTO_APPROVE). */
    public function autoApprove(Comment $comment): void
    {
        $comment->status = CommentStatus::Approved;
        $comment->save();
        $comment->moderations()->create([
            'action' => ModerationAction::Approve,
            'moderation_source' => ModerationSource::Ai,
            'status' => ModerationStatus::Confirmed,
            'reason' => 'No flags found.',
            'reviewed_at' => now(),
        ]);
        $this->notifyAuthor($comment, CommentStatus::Approved, null);
    }

    private function notifyAuthor(Comment|CommentReply $content, CommentStatus $status, ?string $reason): void
    {
        $content->loadMissing($content instanceof Comment ? ['user', 'consultation'] : ['user', 'comment.consultation', 'comment.user']);
        $comment = $content instanceof Comment ? $content : $content->comment;
        $kind = $content instanceof Comment ? 'comment' : 'reply';
        $title = $comment->consultation->title;
        $url = "/consultations/{$comment->consultation_id}";

        [$heading, $message] = match ($status) {
            CommentStatus::Approved => ["Your {$kind} was published", "It is now visible on “{$title}”."],
            CommentStatus::Rejected => ["Your {$kind} was not published", $reason ?: "A moderator decided not to publish it on “{$title}”."],
            CommentStatus::Hidden => ["Your {$kind} was hidden", $reason ?: "A moderator hid it on “{$title}”."],
            CommentStatus::Pending => [null, null],
        };

        if ($heading) {
            $content->user->notify(new SystemNotification("{$kind}_{$status->value}", $heading, $message, $url));
        }

        if ($content instanceof CommentReply && $status === CommentStatus::Approved) {
            $this->notifyReply($content);
        }
    }

    public function notifyReply(CommentReply $reply): void
    {
        $reply->loadMissing(['comment.user', 'comment.consultation']);

        if ($reply->comment->user_id !== $reply->user_id) {
            $reply->comment->user->notify(new SystemNotification(
                'comment_reply',
                $reply->is_official ? 'The consultation team replied to you' : 'New reply to your comment',
                mb_strimwidth($reply->content, 0, 160, '…'),
                "/consultations/{$reply->comment->consultation_id}",
            ));
        }
    }
}
