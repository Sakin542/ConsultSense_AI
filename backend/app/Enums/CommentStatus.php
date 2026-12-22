<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Moderation state of a comment or reply.
 */
enum CommentStatus: string
{
    use HasValues;

    case Pending = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';
    case Hidden = 'hidden';
}
