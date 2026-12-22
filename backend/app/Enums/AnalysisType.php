<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

/**
 * Kind of AI processing job.
 */
enum AnalysisType: string
{
    use HasValues;

    case Sentiment = 'sentiment';
    case Emotion = 'emotion';
    case TopicExtraction = 'topic_extraction';
    case KeywordExtraction = 'keyword_extraction';
    case SuggestionDetection = 'suggestion_detection';
    case FullAnalysis = 'full_analysis';
}
