<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Who produced the moderation record.
 */
enum ModerationSource: string
{
    use HasValues;

    case Ai = 'ai';
    case Human = 'human';
}
