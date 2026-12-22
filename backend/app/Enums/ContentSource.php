<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Whether a topic, keyword or tag came from the AI service or a person.
 */
enum ContentSource: string
{
    use HasValues;

    case Ai = 'ai';
    case Manual = 'manual';
}
