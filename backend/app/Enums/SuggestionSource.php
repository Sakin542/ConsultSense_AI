<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Origin of a suggestion. AI-detected suggestions are never shown as citizen statements.
 */
enum SuggestionSource: string
{
    use HasValues;

    case Citizen = 'citizen';
    case AiDetected = 'ai_detected';
    case Admin = 'admin';
}
