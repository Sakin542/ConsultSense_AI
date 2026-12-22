<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Why a user reported content.
 */
enum ReportReason: string
{
    use HasValues;

    case Spam = 'spam';
    case Abusive = 'abusive';
    case HateSpeech = 'hate_speech';
    case Misinformation = 'misinformation';
    case OffTopic = 'off_topic';
    case PersonalInformation = 'personal_information';
    case Other = 'other';
}
