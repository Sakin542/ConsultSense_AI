<?php

namespace App\Http\Resources\Api\V1\Admin;

use App\Http\Resources\Api\V1\CommentResource;
use App\Models\Moderation;
use App\Models\Report;
use Illuminate\Http\Request;

/**
 * A comment with the AI's reasons, moderation history and citizen reports.
 */
class AdminCommentResource extends CommentResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $insight = $this->insight;

        return [
            ...parent::toArray($request),
            'topics' => $this->topics->map(fn ($t) => ['id' => $t->id, 'name' => $t->name]),
            'priority' => $insight?->priority,
            'priorityScore' => $insight?->priority_score,
            'flagged' => (bool) $insight?->is_flagged,
            'needsReview' => $insight?->needs_review && ! $insight->reviewed_at,
            'details' => $insight?->details,
            'moderation' => $this->moderations->map(fn (Moderation $m) => [
                'id' => $m->id,
                'action' => $m->action->value,
                'source' => $m->moderation_source->value,
                'status' => $m->status->value,
                'reason' => $m->reason,
                'at' => $m->created_at->toIso8601String(),
            ]),
            'reports' => $this->reports->map(fn (Report $r) => ['id' => $r->id, 'reason' => $r->reason->value, 'description' => $r->description, 'status' => $r->status->value]),
        ];
    }
}
