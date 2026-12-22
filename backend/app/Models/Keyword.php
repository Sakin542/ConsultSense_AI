<?php

namespace App\Models;

use App\Enums\ContentSource;
use Database\Factories\KeywordFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Str;

class Keyword extends Model
{
    /** @use HasFactory<KeywordFactory> */
    use HasFactory;

    /**
     * normalized_keyword is derived from keyword on save.
     *
     * @var list<string>
     */
    protected $fillable = ['keyword', 'language', 'source'];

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
     * Lower-cased, trimmed, single-spaced form used for uniqueness and lookups.
     */
    public static function normalize(string $keyword): string
    {
        return Str::of($keyword)->squish()->lower()->toString();
    }

    protected static function booted(): void
    {
        static::saving(function (self $keyword) {
            $keyword->normalized_keyword = self::normalize($keyword->keyword);
        });
    }

    /**
     * @return BelongsToMany<Comment, $this>
     */
    public function comments(): BelongsToMany
    {
        return $this->belongsToMany(Comment::class)
            ->using(CommentKeyword::class)
            ->withPivot(['id', 'relevance_score', 'source'])
            ->withTimestamps();
    }
}
