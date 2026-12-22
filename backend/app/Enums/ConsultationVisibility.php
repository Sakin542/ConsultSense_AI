<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Who may see a consultation: everyone, signed-in users, or staff only.
 */
enum ConsultationVisibility: string
{
    use HasValues;

    case Public = 'public';
    case Registered = 'registered';
    case Private = 'private';
}
