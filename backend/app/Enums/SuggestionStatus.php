<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Review state of a suggestion.
 */
enum SuggestionStatus: string
{
    use HasValues;

    case Pending = 'pending';
    case Reviewed = 'reviewed';
    case Accepted = 'accepted';
    case Rejected = 'rejected';
}
