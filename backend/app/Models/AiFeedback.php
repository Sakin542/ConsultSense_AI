<?php

namespace App\Models;

use App\Enums\SentimentLabel;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiFeedback extends Model
{
    protected $table = 'ai_feedback';

    /**
     * @var list<string>
     */
    protected $fillable = ['user_id', 'predicted_sentiment', 'sentiment', 'emotion', 'opinion', 'note', 'model_version'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'predicted_sentiment' => SentimentLabel::class,
            'sentiment' => SentimentLabel::class,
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
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
