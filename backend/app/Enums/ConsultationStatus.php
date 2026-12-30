<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Lifecycle of a consultation.
 */
enum ConsultationStatus: string
{
    use HasValues;

    case Draft = 'draft';
    case Review = 'review';
    case Published = 'published';
    case Closed = 'closed';
    case Analysis = 'analysis';
    case OutcomePublished = 'outcome_published';
    case Archived = 'archived';

    /**
     * Comments, AI analysis and human review all happen while Published;
     * the final analysis and report happen in Analysis.
     *
     * @return list<self>
     */
    public function next(): array
    {
        return match ($this) {
            self::Draft => [self::Review, self::Archived],
            self::Review => [self::Published, self::Draft],
            self::Published => [self::Closed],
            self::Closed => [self::Published, self::Analysis, self::Archived],
            self::Analysis => [self::OutcomePublished, self::Closed],
            self::OutcomePublished => [self::Archived],
            self::Archived => [],
        };
    }

    /**
     * @return list<self>
     */
    public static function visible(): array
    {
        return [self::Published, self::Closed, self::Analysis, self::OutcomePublished];
    }
}
