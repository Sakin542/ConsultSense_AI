<?php

use App\Enums\AnalysisStatus;
use App\Enums\AnalysisType;
use App\Enums\CommentStatus;
use App\Enums\ConsultationStatus;
use App\Enums\ConsultationVisibility;
use App\Enums\QuestionType;
use App\Enums\UserStatus;
use App\Models\AIAnalysis;
use App\Models\Comment;
use App\Models\Consultation;
use App\Models\ConsultationQuestion;
use App\Models\User;
use Illuminate\Support\Facades\DB;

it('stores question options as JSON and reads them back as arrays', function () {
    $question = ConsultationQuestion::factory()->singleChoice(['Bus', 'Metro', 'Cycle'])->create();

    $fresh = $question->fresh();

    expect($fresh->options)->toBe(['Bus', 'Metro', 'Cycle'])
        ->and($fresh->question_type)->toBe(QuestionType::SingleChoice)
        ->and($fresh->is_required)->toBeFalse();
});

it('casts AI analysis metadata, status and timing', function () {
    $analysis = AIAnalysis::factory()->create([
        'request_metadata' => ['queue' => 'ai', 'attempt' => 2],
        'result_metadata' => ['tokens' => 120],
    ])->fresh();

    expect($analysis->request_metadata)->toBe(['queue' => 'ai', 'attempt' => 2])
        ->and($analysis->result_metadata)->toBe(['tokens' => 120])
        ->and($analysis->analysis_type)->toBe(AnalysisType::FullAnalysis)
        ->and($analysis->status)->toBe(AnalysisStatus::Completed)
        ->and($analysis->processing_time_ms)->toBe(850);
});

it('fingerprints analysis input for duplicate detection', function () {
    $a = AIAnalysis::hashInput(' Metro fares are too high ', AnalysisType::Sentiment, 'v1');
    $b = AIAnalysis::hashInput('Metro fares are too high', AnalysisType::Sentiment, 'v1');

    expect($a)->toBe($b)->toHaveLength(64)
        ->and(AIAnalysis::hashInput('Metro fares are too high', AnalysisType::Emotion, 'v1'))->not->toBe($a);
});

it('starts comments as pending moderation and consultations as drafts', function () {
    $consultation = new Consultation(['title' => 'T', 'slug' => 't', 'description' => 'D']);
    $comment = new Comment(['content' => 'Hello']);

    expect($consultation->status)->toBe(ConsultationStatus::Draft)
        ->and($consultation->visibility)->toBe(ConsultationVisibility::Public)
        ->and($comment->status)->toBe(CommentStatus::Pending)
        ->and($comment->is_anonymous)->toBeFalse()
        ->and((new User)->status)->toBe(UserStatus::Active);
});

it('lists only published, public consultations that are open now', function () {
    $open = Consultation::factory()->create();
    Consultation::factory()->draft()->create();
    Consultation::factory()->closed()->create();
    Consultation::factory()->create(['visibility' => ConsultationVisibility::Private]);
    Consultation::factory()->create(['start_date' => now()->addWeek(), 'end_date' => now()->addMonth()]);

    expect(Consultation::query()->openForFeedback()->pluck('id')->all())->toBe([$open->id]);
});

it('filters comments by moderation state', function () {
    $approved = Comment::factory()->create();
    $pending = Comment::factory()->pending()->create();

    expect(Comment::query()->approved()->pluck('id')->all())->toBe([$approved->id])
        ->and(Comment::query()->pending()->pluck('id')->all())->toBe([$pending->id]);
});

it('loads a page of comments with their relations in a fixed number of queries', function () {
    $consultation = Consultation::factory()->create();
    Comment::factory()->count(5)->for($consultation)->create();

    DB::enableQueryLog();
    $page = $consultation->comments()->approved()->with(['user', 'latestSentiment', 'topics'])->paginate(10);
    $page->each(fn (Comment $c) => [$c->user->name, $c->latestSentiment, $c->topics->count()]);
    $queries = count(DB::getQueryLog());

    // count + page + users (+ their roles) + sentiment + topics, regardless of page size.
    expect($page->total())->toBe(5)->and($queries)->toBeLessThanOrEqual(6);
});
