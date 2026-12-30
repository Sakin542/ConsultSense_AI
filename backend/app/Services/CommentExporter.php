<?php

namespace App\Services;

use App\Models\Comment;
use Illuminate\Database\Eloquent\Builder;

/**
 * Writes comments with their AI labels as CSV (opens in Excel) or JSON. Names, emails and
 * account ids are never exported.
 */
class CommentExporter
{
    private const COLUMNS = ['id', 'consultation', 'submitted_at', 'status', 'language', 'sentiment', 'confidence', 'emotion', 'opinion', 'priority', 'topics', 'reviewed_by_person', 'comment'];

    /**
     * @param  Builder<Comment>  $comments
     * @param  resource  $stream
     */
    public function write(Builder $comments, string $format, $stream): void
    {
        $rows = $comments->with(['insight', 'topics:id,name', 'consultation:id,title'])->lazyById(500);

        if ($format === 'json') {
            fwrite($stream, '[');
            $first = true;
            foreach ($rows as $comment) {
                fwrite($stream, ($first ? '' : ',').json_encode($this->row($comment), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
                $first = false;
            }
            fwrite($stream, ']');

            return;
        }

        fwrite($stream, "\u{FEFF}"); // Excel needs this to read Bengali correctly.
        fputcsv($stream, self::COLUMNS, escape: '');
        foreach ($rows as $comment) {
            fputcsv($stream, array_map($this->safeCell(...), $this->row($comment)), escape: '');
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function row(Comment $comment): array
    {
        $insight = $comment->insight;

        return array_combine(self::COLUMNS, [
            $comment->id, $comment->consultation->title, $comment->submitted_at?->toIso8601String(), $comment->status->value, $comment->language,
            $insight?->sentiment->value, $insight?->confidence, $insight?->emotion?->value, $insight?->opinion->value, $insight?->priority,
            $comment->topics->pluck('name')->implode(', '), $insight ? ($insight->reviewed_at ? 'yes' : 'no') : null, $comment->content,
        ]);
    }

    /** Stops a spreadsheet from running a comment that starts like a formula. */
    private function safeCell(mixed $value): mixed
    {
        return is_string($value) && preg_match('/^[=+\-@\t\r]/', $value) ? "'".$value : $value;
    }
}
