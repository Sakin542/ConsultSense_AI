<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Emotion classes produced by the AI service.
 */
enum EmotionLabel: string
{
    use HasValues;

    case Satisfaction = 'satisfaction';
    case Frustration = 'frustration';
    case Concern = 'concern';
    case Anger = 'anger';
    case Hope = 'hope';
    case Sadness = 'sadness';
    case Joy = 'joy';
    case Fear = 'fear';
    case Surprise = 'surprise';
    case Disappointment = 'disappointment';
}
