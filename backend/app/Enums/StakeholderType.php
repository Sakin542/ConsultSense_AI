<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Self-declared on the profile. Shown only in grouped analytics.
 */
enum StakeholderType: string
{
    use HasValues;

    case Citizen = 'citizen';
    case Student = 'student';
    case Farmer = 'farmer';
    case Worker = 'worker';
    case Business = 'business';
    case Ngo = 'ngo';
    case Academic = 'academic';
    case Government = 'government';
    case Other = 'other';
}
