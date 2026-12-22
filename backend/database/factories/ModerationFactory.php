<?php

namespace Database\Factories;

use App\Enums\ModerationAction;
use App\Enums\ModerationSource;
use App\Enums\ModerationStatus;
use App\Models\Comment;
use App\Models\CommentReply;
use App\Models\Moderation;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Moderation>
 */
class ModerationFactory extends Factory
{
    /**
     * A confirmed human decision on a comment.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'comment_id' => Comment::factory(),
            'comment_reply_id' => null,
            'moderator_id' => User::factory()->admin(),
            'action' => ModerationAction::Approve,
            'reason' => null,
            'moderation_source' => ModerationSource::Human,
            'status' => ModerationStatus::Confirmed,
            'reviewed_at' => now(),
        ];
    }

    /**
     * An AI flag that still waits for a human.
     */
    public function aiFlag(string $reason = 'Possible abusive language.'): static
    {
        return $this->state([
            'moderator_id' => null,
            'action' => ModerationAction::Flag,
            'reason' => $reason,
            'moderation_source' => ModerationSource::Ai,
            'status' => ModerationStatus::PendingReview,
            'reviewed_at' => null,
        ]);
    }

    public function forReply(): static
    {
        return $this->state([
            'comment_id' => null,
            'comment_reply_id' => CommentReply::factory(),
        ]);
    }
}
