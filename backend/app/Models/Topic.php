<?php

namespace App\Models;

use App\Enums\ContentSource;
use Database\Factories\TopicFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Topic extends Model
{
    /** @use HasFactory<TopicFactory> */
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = ['name', 'slug', 'description', 'source'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'source' => ContentSource::class,
        ];
    }

    /**
     * @return BelongsToMany<Comment, $this>
     */
    public function comments(): BelongsToMany
    {
        return $this->belongsToMany(Comment::class)
            ->using(CommentTopic::class)
            ->withPivot(['id', 'confidence_score', 'source'])
            ->withTimestamps();
    }
}
