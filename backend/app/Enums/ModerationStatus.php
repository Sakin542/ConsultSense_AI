<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * AI flags start as pending_review; only a human makes a decision confirmed or dismissed.
 */
enum ModerationStatus: string
{
    use HasValues;

    case PendingReview = 'pending_review';
    case Confirmed = 'confirmed';
    case Dismissed = 'dismissed';
}
