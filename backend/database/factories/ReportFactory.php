<?php

namespace Database\Factories;

use App\Enums\ReportReason;
use App\Enums\ReportStatus;
use App\Models\Comment;
use App\Models\Report;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Report>
 */
class ReportFactory extends Factory
{
    /**
     * A pending report about a comment.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'consultation_id' => null,
            'comment_id' => Comment::factory(),
            'comment_reply_id' => null,
            'reason' => ReportReason::Spam,
            'description' => fake()->sentence(),
            'status' => ReportStatus::Pending,
            'reviewed_by' => null,
            'reviewed_at' => null,
            'resolution_note' => null,
        ];
    }
}
