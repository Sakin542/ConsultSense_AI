<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Account state. Only active users may log in.
 */
enum UserStatus: string
{
    use HasValues;

    case Active = 'active';
    case Suspended = 'suspended';
    case Deactivated = 'deactivated';
}
