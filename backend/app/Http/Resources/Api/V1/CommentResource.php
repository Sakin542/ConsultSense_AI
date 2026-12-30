<?php

namespace App\Http\Resources\Api\V1;

use App\Models\Comment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Never shows who wrote an anonymous comment, not even to administrators.
 *
 * @mixin Comment
 */
class CommentResource extends JsonResource
{
    public const LANGUAGES = ['en' => 'English', 'bn' => 'Bengali', 'mixed' => 'Bengali-English Mixed', 'und' => 'Unknown'];

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        if ($this->relationLoaded('replies')) {
            $this->replies->each->setRelation('comment', $this->resource);
        }

        return [
            'id' => $this->id,
            'consultationId' => $this->consultation_id,
            'consultation' => $this->whenLoaded('consultation', fn () => $this->consultation->title),
            'author' => $this->is_anonymous ? 'Anonymous' : $this->user->name,
            'anonymous' => $this->is_anonymous,
            'mine' => $this->user_id === $request->user()?->id,
            'status' => $this->status->value,
            'createdAt' => ($this->submitted_at ?? $this->created_at)->toIso8601String(),
            'text' => $this->content,
            'language' => self::LANGUAGES[$this->language] ?? $this->language,
            // Null until the AI has read the comment.
            'sentiment' => $this->insight?->sentiment->value,
            'confidence' => $this->insight?->confidence,
            'emotion' => ucfirst($this->insight?->emotion?->value ?? 'neutral'),
            'opinion' => $this->insight ? ucfirst($this->insight->opinion->value) : null,
            'review' => $this->insight?->reviewed_at ? 'human' : 'ai',
            'replies' => $this->whenLoaded('replies', fn () => $this->replies->count(), 0),
            'thread' => ReplyResource::collection($this->whenLoaded('replies')),
        ];
    }
}
