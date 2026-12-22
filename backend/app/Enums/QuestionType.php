<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Answer format of a consultation question.
 */
enum QuestionType: string
{
    use HasValues;

    case Text = 'text';
    case Textarea = 'textarea';
    case SingleChoice = 'single_choice';
    case MultipleChoice = 'multiple_choice';
    case Rating = 'rating';
    case YesNo = 'yes_no';
}
