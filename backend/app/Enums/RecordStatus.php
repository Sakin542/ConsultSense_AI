<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Generic on/off state for reference data (categories, questions).
 */
enum RecordStatus: string
{
    use HasValues;

    case Active = 'active';
    case Inactive = 'inactive';
}
