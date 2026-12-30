<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

enum AiReportStatus: string
{
    use HasValues;

    case Generating = 'generating';
    case AwaitingReview = 'awaiting_review';
    case Approved = 'approved';
    case Rejected = 'rejected';
    case Failed = 'failed';
}
