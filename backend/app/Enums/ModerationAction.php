<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * What a moderation record does to its content.
 */
enum ModerationAction: string
{
    use HasValues;

    case Approve = 'approve';
    case Reject = 'reject';
    case Hide = 'hide';
    case Restore = 'restore';
    case Flag = 'flag';
}
