<?php

use App\Enums\AiReportStatus;
use App\Enums\AnalysisStatus;
use App\Enums\CommentStatus;
use App\Exceptions\AiServiceException;
use App\Jobs\AnalyzeComment;
use App\Models\AiAlert;
use App\Models\Comment;
use App\Models\Consultation;
use App\Models\User;
use App\Services\AnomalyDetector;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    Http::preventStrayRequests();
    config(['services.ai.url' => 'http://ai.test', 'services.ai.token' => 'secret']);
    $this->consultation = Consultation::factory()->create();
});

function fakeAnalysis(string $fixture = 'analyze'): void
{
    Http::fake(['ai.test/v1/comments/analyze' => Http::response(aiFixture($fixture))]);
}

it('stores everything the AI found in a comment', function () {
    fakeAnalysis();
    $comment = Comment::factory()->for($this->consultation)->pending()->create(['content' => 'The bus fare is too expensive']);

    AnalyzeComment::dispatchSync($comment);

    $comment = $comment->fresh(['insight', 'latestSentiment', 'topics', 'suggestions', 'citizenQuestions']);
    expect($comment->insight->sentiment->value)->toBe('negative')
        ->and($comment->latestSentiment->sentiment_label->value)->toBe('negative')
        ->and($comment->topics->pluck('name'))->toContain('Transport')
        ->and($comment->suggestions)->toHaveCount(1)
        ->and($comment->citizenQuestions)->toHaveCount(1)
        ->and($comment->status)->toBe(CommentStatus::Pending);
    Http::assertSent(fn ($request) => $request->hasHeader('Authorization', 'Bearer secret'));
});

it('does not analyse unchanged text twice and does not duplicate results when forced', function () {
    fakeAnalysis();
    $comment = Comment::factory()->for($this->consultation)->create();

    AnalyzeComment::dispatchSync($comment);
    AnalyzeComment::dispatchSync($comment->fresh());
    Http::assertSentCount(1);

    AnalyzeComment::dispatchSync($comment->fresh(), true);
    expect($comment->suggestions()->count())->toBe(1)->and($comment->insight()->count())->toBe(1);
});

it('drops a result when the comment was edited meanwhile', function () {
    $comment = Comment::factory()->for($this->consultation)->create();
    Http::fake(function () use ($comment) {
        Comment::query()->whereKey($comment->id)->update(['content' => 'Edited']);

        return Http::response(aiFixture('analyze'));
    });

    AnalyzeComment::dispatchSync($comment);

    expect($comment->insight()->exists())->toBeFalse();
});

it('flags suspicious comments for a person and never decides itself', function () {
    fakeAnalysis('analyze-flagged');
    config(['consultsense.auto_approve' => true]);
    $comment = Comment::factory()->for($this->consultation)->pending()->create();

    AnalyzeComment::dispatchSync($comment);

    expect($comment->fresh()->status)->toBe(CommentStatus::Pending)
        ->and($comment->moderations()->pendingReview()->count())->toBe(1);
    $this->actingAs(User::factory()->admin()->create())->getJson('/api/v1/admin/comments?flagged=1')->assertJsonCount(1, 'data.comments');
});

it('publishes clean comments only when automatic approval is on', function (bool $enabled, CommentStatus $expected) {
    fakeAnalysis();
    config(['consultsense.auto_approve' => $enabled]);
    $comment = Comment::factory()->for($this->consultation)->pending()->create();

    AnalyzeComment::dispatchSync($comment);

    expect($comment->fresh()->status)->toBe($expected);
})->with([[true, CommentStatus::Approved], [false, CommentStatus::Pending]]);

it('records a failed analysis and keeps the comment', function () {
    Http::fake(['*' => Http::response(['detail' => 'boom'], 500)]);
    $comment = Comment::factory()->for($this->consultation)->create();

    expect(fn () => AnalyzeComment::dispatchSync($comment))->toThrow(AiServiceException::class)
        ->and($comment->aiAnalyses()->first()->status)->toBe(AnalysisStatus::Failed);
});

it('keeps the original prediction when a reviewer corrects it twice', function () {
    fakeAnalysis();
    $comment = Comment::factory()->for($this->consultation)->create();
    AnalyzeComment::dispatchSync($comment);
    $review = fn (string $label) => $this->actingAs(User::factory()->admin()->create())->postJson("/api/v1/admin/comments/{$comment->id}/ai-review", ['sentiment' => $label]);

    $review('mixed')->assertOk();
    $review('neutral')->assertOk();

    expect($comment->insight()->first()->sentiment->value)->toBe('neutral')
        ->and($comment->aiFeedback()->get()->pluck('predicted_sentiment.value')->all())->toBe(['negative', 'negative']);
    $this->getJson("/api/v1/comments?consultation_id={$this->consultation->id}")->assertJsonPath('data.comments.0.review', 'human');
});

it('publishes an AI report only after an administrator approves it', function (bool $approved) {
    Http::fake([
        'ai.test/v1/reports' => Http::response(['run_id' => $run = fake()->uuid(), 'draft' => ['executive_summary' => 'Draft', 'generated_by' => 'rules'], 'insights' => aiFixture('insights')]),
        "ai.test/v1/reports/{$run}/review" => Http::response(['report' => $approved ? ['executive_summary' => 'Edited'] : null]),
    ]);
    Comment::factory()->for($this->consultation)->create();

    $id = $this->actingAs(User::factory()->admin()->create())->postJson("/api/v1/admin/consultations/{$this->consultation->id}/ai-reports")->assertAccepted()->json('data.id');
    $this->getJson("/api/v1/consultations/{$this->consultation->id}")->assertJsonPath('data.report', null);

    $this->postJson("/api/v1/admin/ai-reports/{$id}/review", ['approved' => $approved, 'executive_summary' => 'Edited'])->assertOk();
    $this->getJson("/api/v1/consultations/{$this->consultation->id}")->assertJsonPath('data.report.content.executive_summary', $approved ? 'Edited' : null);
})->with([true, false]);

it('can still approve a draft when the AI service lost the paused run', function () {
    Http::fake(['*' => Http::response(['detail' => 'gone'], 404)]);
    $report = $this->consultation->aiReports()->create(['run_id' => fake()->uuid(), 'status' => AiReportStatus::AwaitingReview, 'content' => ['executive_summary' => 'Saved draft']]);

    $this->actingAs(User::factory()->admin()->create())->postJson("/api/v1/admin/ai-reports/{$report->id}/review", ['approved' => true])->assertOk();

    expect($report->fresh()->content['executive_summary'])->toBe('Saved draft');
});

it('gives the assistant published comments only', function () {
    Http::fake(['ai.test/v1/assistant' => Http::response(['answer' => 'Fares [#1]', 'citations' => [], 'generated_by' => 'llm'])]);
    Comment::factory()->for($this->consultation)->create(['content' => 'Published words']);
    Comment::factory()->for($this->consultation)->pending()->create(['content' => 'Hidden words']);

    $this->actingAs(User::factory()->create())->postJson("/api/v1/consultations/{$this->consultation->id}/ask", ['question' => 'What about fares?'])->assertOk();

    Http::assertSent(fn ($request) => str_contains($request->body(), 'Published words') && ! str_contains($request->body(), 'Hidden words'));
});

it('explains when a tool needs a language model', function () {
    Http::fake(['*' => Http::response(['detail' => 'x', 'code' => 'llm_unavailable'], 503)]);
    $comment = Comment::factory()->for($this->consultation)->create();

    $this->actingAs(User::factory()->create())->postJson("/api/v1/comments/{$comment->id}/translate", ['target' => 'bn'])
        ->assertServiceUnavailable()->assertJsonPath('code', 'llm_unavailable');
});

it('raises one alert for a sudden rise in comments', function () {
    User::factory()->admin()->create();
    Comment::factory()->count(12)->for($this->consultation)->create();

    expect(app(AnomalyDetector::class)->run())->toBe(1)
        ->and(app(AnomalyDetector::class)->run())->toBe(0)
        ->and(AiAlert::query()->first()->type)->toBe('volume_spike');
});
