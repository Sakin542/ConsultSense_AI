<?php

namespace App\Models;

use App\Enums\ContentSource;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\Pivot;

/**
 * Pivot between Comment and Keyword, with the AI score and its source.
 * Each comment/keyword pair is unique (database constraint).
 */
class CommentKeyword extends Pivot
{
    protected $table = 'comment_keyword';

    public $incrementing = true;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'relevance_score' => 'float',
            'source' => ContentSource::class,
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
     * @return BelongsTo<Keyword, $this>
     */
    public function keyword(): BelongsTo
    {
        return $this->belongsTo(Keyword::class);
    }
}
