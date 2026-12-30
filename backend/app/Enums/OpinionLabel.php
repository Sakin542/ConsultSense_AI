<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

enum OpinionLabel: string
{
    use HasValues;

    case Support = 'support';
    case Opposition = 'opposition';
    case Neutral = 'neutral';
    case Conditional = 'conditional';
    case Suggestion = 'suggestion';
    case Complaint = 'complaint';
    case Question = 'question';
    case Request = 'request';
    case Concern = 'concern';
}
