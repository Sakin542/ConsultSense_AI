<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Sentiment classes produced by the AI service.
 */
enum SentimentLabel: string
{
    use HasValues;

    case Positive = 'positive';
    case Negative = 'negative';
    case Neutral = 'neutral';
    case Mixed = 'mixed';
}
