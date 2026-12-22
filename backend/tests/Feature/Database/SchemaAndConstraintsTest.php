<?php

use App\Models\Comment;
use App\Models\CommentReply;
use App\Models\Consultation;
use App\Models\ConsultationCategory;
use App\Models\ConsultationQuestion;
use App\Models\EmotionResult;
use App\Models\Keyword;
use App\Models\Moderation;
use App\Models\Report;
use App\Models\SentimentResult;
use App\Models\Suggestion;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

it('creates every table of the 19 models', function (string $table) {
    expect(Schema::hasTable($table))->toBeTrue();
})->with([
    'users', 'roles', 'consultations', 'consultation_categories', 'consultation_questions',
    'comments', 'comment_replies', 'sentiment_results', 'emotion_results', 'topics', 'keywords',
    'comment_topic', 'comment_keyword', 'suggestions', 'moderations', 'notifications',
    'ai_analyses', 'audit_logs', 'reports',
]);

it('extends the existing users table without replacing it', function () {
    expect(Schema::hasColumns('users', ['role_id', 'phone', 'profile_image', 'status', 'last_login_at', 'email_verified_at']))->toBeTrue();
});

it('rejects a comment that points to a missing consultation', function () {
    $user = User::factory()->create();

    expect(fn () => DB::table('comments')->insert([
        'consultation_id' => 999999, 'user_id' => $user->id, 'content' => 'Orphan',
        'language' => 'en', 'status' => 'pending', 'is_anonymous' => false,
    ]))->toThrow(QueryException::class);
});

it('requires a comment to have content', function () {
    $consultation = Consultation::factory()->create();

    expect(fn () => DB::table('comments')->insert([
        'consultation_id' => $consultation->id, 'user_id' => $consultation->created_by,
        'language' => 'en', 'status' => 'pending', 'is_anonymous' => false,
    ]))->toThrow(QueryException::class);
});

it('keeps moderation history by refusing to hard-delete moderated content', function () {
    $moderation = Moderation::factory()->create();

    expect(fn () => $moderation->comment->forceDelete())->toThrow(QueryException::class)
        ->and(Moderation::query()->count())->toBe(1);
});

it('keeps AI history by refusing to hard-delete an analysed comment', function () {
    $result = SentimentResult::factory()->create();

    expect(fn () => $result->comment->forceDelete())->toThrow(QueryException::class);
});

it('soft-deletes consultations and comments so related history survives', function () {
    $comment = Comment::factory()->create();
    SentimentResult::factory()->for($comment)->create();

    $comment->consultation->delete();
    $comment->delete();

    expect(Consultation::withTrashed()->count())->toBe(1)
        ->and(Comment::withTrashed()->count())->toBe(1)
        ->and(SentimentResult::query()->count())->toBe(1);
});

it('removes questions together with a hard-deleted consultation', function () {
    $consultation = Consultation::factory()->has(ConsultationQuestion::factory()->count(2), 'questions')->create();

    $consultation->forceDelete();

    expect(ConsultationQuestion::query()->count())->toBe(0);
});

it('prevents duplicate categories, topics and comment tags', function () {
    ConsultationCategory::factory()->create(['slug' => 'environment']);
    expect(fn () => ConsultationCategory::factory()->create(['slug' => 'environment']))->toThrow(QueryException::class);

    $comment = Comment::factory()->create();
    $topic = Topic::factory()->create();
    $keyword = Keyword::factory()->create();
    $comment->topics()->attach($topic);
    $comment->keywords()->attach($keyword);

    expect(fn () => $comment->topics()->attach($topic))->toThrow(QueryException::class)
        ->and(fn () => $comment->keywords()->attach($keyword))->toThrow(QueryException::class);
});

it('treats keywords that differ only in case or spacing as duplicates', function () {
    Keyword::factory()->create(['keyword' => 'Metro Rail', 'language' => 'en']);

    expect(Keyword::query()->value('normalized_keyword'))->toBe('metro rail')
        ->and(fn () => Keyword::factory()->create(['keyword' => '  metro   rail ', 'language' => 'en']))->toThrow(QueryException::class);

    // The same word in another language is a different keyword.
    expect(Keyword::factory()->create(['keyword' => 'Metro Rail', 'language' => 'bn'])->exists)->toBeTrue();
});

it('rejects confidence scores outside 0..1', function (string $model, float $score) {
    expect(fn () => $model::factory()->create(['confidence_score' => $score]))->toThrow(QueryException::class);
})->with([
    'sentiment above 1' => [SentimentResult::class, 1.5],
    'sentiment below 0' => [SentimentResult::class, -0.1],
    'emotion above 1' => [EmotionResult::class, 1.01],
    'emotion below 0' => [EmotionResult::class, -0.5],
]);

it('accepts confidence scores at the 0 and 1 boundaries', function () {
    expect(SentimentResult::factory()->create(['confidence_score' => 1])->confidence_score)->toBe(1.0)
        ->and(EmotionResult::factory()->create(['confidence_score' => 0])->confidence_score)->toBe(0.0);
});

it('rejects an AI suggestion confidence above 1', function () {
    expect(fn () => Suggestion::factory()->aiDetected()->create(['confidence_score' => 2]))->toThrow(QueryException::class);
});

it('rejects a consultation that ends before it starts', function () {
    expect(fn () => Consultation::factory()->create(['start_date' => now(), 'end_date' => now()->subDay()]))
        ->toThrow(QueryException::class);
});

it('allows optional suggestion links to be empty', function () {
    $suggestion = Suggestion::factory()->aiDetected()->create(['comment_id' => null]);

    expect($suggestion->fresh())->comment_id->toBeNull()->user_id->toBeNull();
});

it('requires a moderation to target exactly one comment or reply', function (array $targets) {
    // Model guard (clear error) ...
    expect(fn () => Moderation::factory()->create($targets))->toThrow(LogicException::class);

    // ... and the database CHECK constraint, if the model is bypassed.
    expect(fn () => DB::table('moderations')->insert([...$targets, 'action' => 'flag', 'moderation_source' => 'ai', 'status' => 'pending_review']))
        ->toThrow(QueryException::class);
})->with([
    'no target' => [fn () => ['comment_id' => null, 'comment_reply_id' => null]],
    'two targets' => [fn () => ['comment_id' => Comment::factory()->create()->id, 'comment_reply_id' => CommentReply::factory()->create()->id]],
]);

it('requires a report to target exactly one consultation, comment or reply', function (array $targets) {
    $reporter = User::factory()->create();

    expect(fn () => Report::factory()->create([...$targets, 'user_id' => $reporter->id]))->toThrow(LogicException::class);
    expect(fn () => DB::table('reports')->insert([...$targets, 'user_id' => $reporter->id, 'reason' => 'spam', 'status' => 'pending']))
        ->toThrow(QueryException::class);
})->with([
    'no target' => [fn () => ['consultation_id' => null, 'comment_id' => null, 'comment_reply_id' => null]],
    'two targets' => [fn () => ['consultation_id' => Consultation::factory()->create()->id, 'comment_id' => Comment::factory()->create()->id, 'comment_reply_id' => null]],
]);

it('accepts a report about a consultation alone', function () {
    $report = Report::factory()->create(['comment_id' => null, 'consultation_id' => Consultation::factory()->create()->id]);

    expect($report->exists)->toBeTrue();
});
