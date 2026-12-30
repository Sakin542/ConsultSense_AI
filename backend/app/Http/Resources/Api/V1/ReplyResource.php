<?php

namespace App\Http\Resources\Api\V1;

use App\Models\CommentReply;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin CommentReply
 */
class ReplyResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'commentId' => $this->comment_id,
            'parentId' => $this->parent_reply_id,
            'author' => match (true) {
                $this->is_official => 'Consultation team',
                // An anonymous author stays anonymous in their own thread.
                $this->comment->is_anonymous && $this->comment->user_id === $this->user_id => 'Anonymous',
                default => $this->user->name,
            },
            'official' => $this->is_official,
            'text' => $this->content,
            'status' => $this->status->value,
            'mine' => $this->user_id === $request->user()?->id,
            'createdAt' => $this->created_at->toIso8601String(),
        ];
    }
}
