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
    case Published = 'published';
    case Closed = 'closed';
    case Archived = 'archived';
}
