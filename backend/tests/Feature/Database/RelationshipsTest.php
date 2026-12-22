<?php

use App\Enums\ReportStatus;
use App\Enums\SuggestionSource;
use App\Enums\UserRole;
use App\Models\AIAnalysis;
use App\Models\AuditLog;
use App\Models\Comment;
use App\Models\CommentKeyword;
use App\Models\CommentReply;
use App\Models\CommentTopic;
use App\Models\Consultation;
use App\Models\ConsultationCategory;
use App\Models\ConsultationQuestion;
use App\Models\EmotionResult;
use App\Models\Keyword;
use App\Models\Moderation;
use App\Models\Notification;
use App\Models\Report;
use App\Models\SentimentResult;
use App\Models\Suggestion;
use App\Models\Topic;
use App\Models\User;
use App\Services\AuditLogger;
use Tests\Fixtures\TestDatabaseNotification;

it('links users and roles', function () {
    $admin = User::factory()->admin()->create();

    expect($admin->role->name)->toBe(UserRole::Admin)
        ->and($admin->role->users->pluck('id'))->toContain($admin->id);
});

it('links consultations to their category, creator and ordered questions', function () {
    $category = ConsultationCategory::factory()->create();
    $consultation = Consultation::factory()->for($category, 'category')->create();
    ConsultationQuestion::factory()->for($consultation)->create(['display_order' => 2, 'question_text' => 'Second?']);
    ConsultationQuestion::factory()->for($consultation)->create(['display_order' => 1, 'question_text' => 'First?']);

    expect($consultation->category->is($category))->toBeTrue()
        ->and($category->consultations->pluck('id'))->toContain($consultation->id)
        ->and($consultation->creator->isAdmin())->toBeTrue()
        ->and($consultation->creator->consultations->pluck('id'))->toContain($consultation->id)
        ->and($consultation->questions->pluck('question_text')->all())->toBe(['First?', 'Second?']);
});

it('links comments to their consultation, author, parent and replies', function () {
    $comment = Comment::factory()->create();
    $followUp = Comment::factory()->for($comment->consultation)->for($comment->user)->create(['parent_comment_id' => $comment->id]);
    $reply = CommentReply::factory()->for($comment)->create();
    $nested = CommentReply::factory()->for($comment)->create(['parent_reply_id' => $reply->id]);

    expect($comment->consultation->comments->pluck('id'))->toContain($comment->id)
        ->and($comment->user->comments)->toHaveCount(2)
        ->and($followUp->parent->is($comment))->toBeTrue()
        ->and($comment->children->pluck('id')->all())->toBe([$followUp->id])
        ->and($comment->replies)->toHaveCount(2)
        ->and($reply->children->pluck('id')->all())->toBe([$nested->id])
        ->and($nested->parent->is($reply))->toBeTrue()
        ->and($reply->user->commentReplies->pluck('id'))->toContain($reply->id);
});

it('links comments to AI analyses and keeps every sentiment run', function () {
    $comment = Comment::factory()->create();
    $analysis = AIAnalysis::factory()->for($comment)->create();
    $old = SentimentResult::factory()->for($comment)->create(['ai_analysis_id' => $analysis->id, 'analyzed_at' => now()->subDay(), 'sentiment_label' => 'negative']);
    $new = SentimentResult::factory()->for($comment)->create(['analyzed_at' => now(), 'sentiment_label' => 'positive']);
    EmotionResult::factory()->for($comment)->count(2)->sequence(['emotion_label' => 'hope'], ['emotion_label' => 'concern'])->create(['ai_analysis_id' => $analysis->id]);

    expect($comment->aiAnalyses->pluck('id')->all())->toBe([$analysis->id])
        ->and($analysis->comment->is($comment))->toBeTrue()
        ->and($comment->sentimentResults)->toHaveCount(2)
        ->and($comment->latestSentiment->is($new))->toBeTrue()
        ->and($analysis->sentimentResults->pluck('id')->all())->toBe([$old->id])
        ->and($old->aiAnalysis->is($analysis))->toBeTrue()
        ->and($comment->emotionResults->pluck('emotion_label.value')->sort()->values()->all())->toBe(['concern', 'hope'])
        ->and($analysis->emotionResults)->toHaveCount(2);
});

it('tags comments with topics and keywords through scored pivots', function () {
    $comment = Comment::factory()->create();
    $topic = Topic::factory()->create();
    $keyword = Keyword::factory()->create();

    $comment->topics()->attach($topic, ['confidence_score' => 0.9, 'source' => 'ai']);
    $comment->keywords()->attach($keyword, ['relevance_score' => 0.4, 'source' => 'manual']);

    $tagged = $comment->fresh(['topics', 'keywords']);

    expect($tagged->topics->first()->pivot)->toBeInstanceOf(CommentTopic::class)
        ->and($tagged->topics->first()->pivot->confidence_score)->toBe(0.9)
        ->and($tagged->keywords->first()->pivot)->toBeInstanceOf(CommentKeyword::class)
        ->and($tagged->keywords->first()->pivot->relevance_score)->toBe(0.4)
        ->and($topic->comments->pluck('id')->all())->toBe([$comment->id])
        ->and($keyword->comments->pluck('id')->all())->toBe([$comment->id]);
});

it('links suggestions and tells AI-detected ones apart from citizen ones', function () {
    $comment = Comment::factory()->create();
    $citizen = Suggestion::factory()->for($comment->consultation)->create();
    $ai = Suggestion::factory()->aiDetected()->for($comment->consultation)->for($comment)->create();

    expect($citizen->consultation->suggestions)->toHaveCount(2)
        ->and($citizen->user->suggestions->pluck('id')->all())->toBe([$citizen->id])
        ->and($citizen->isAiDetected())->toBeFalse()
        ->and($ai->isAiDetected())->toBeTrue()
        ->and($ai->user)->toBeNull()
        ->and($ai->comment->suggestions->pluck('id')->all())->toBe([$ai->id])
        ->and(Suggestion::query()->fromSource(SuggestionSource::AiDetected)->pluck('id')->all())->toBe([$ai->id]);
});

it('links moderation records to their content and moderator', function () {
    $decision = Moderation::factory()->create();
    $flag = Moderation::factory()->aiFlag()->forReply()->create();

    expect($decision->comment->moderations->pluck('id')->all())->toBe([$decision->id])
        ->and($decision->moderator->moderations->pluck('id')->all())->toBe([$decision->id])
        ->and($flag->commentReply->moderations->pluck('id')->all())->toBe([$flag->id])
        ->and($flag->moderator)->toBeNull()
        ->and(Moderation::query()->pendingReview()->pluck('id')->all())->toBe([$flag->id]);
});

it('links content reports to the reporter, reviewer and target', function () {
    $report = Report::factory()->create();
    $reviewer = User::factory()->admin()->create();
    $report->reviewer()->associate($reviewer);
    $report->status = ReportStatus::Resolved;
    $report->save();

    expect($report->user->reports->pluck('id')->all())->toBe([$report->id])
        ->and($reviewer->reviewedReports->pluck('id')->all())->toBe([$report->id])
        ->and($report->comment->reports->pluck('id')->all())->toBe([$report->id])
        ->and(Report::query()->open()->count())->toBe(0);
});

it('stores Laravel database notifications as App notifications', function () {
    $user = User::factory()->create();

    $user->notify(new TestDatabaseNotification('Consultation closed', 'Thank you for taking part.'));

    $notification = $user->notifications()->first();

    expect($notification)->toBeInstanceOf(Notification::class)
        ->and($notification->title)->toBe('Consultation closed')
        ->and($notification->message)->toBe('Thank you for taking part.')
        ->and($notification->user->is($user))->toBeTrue()
        ->and($user->unreadNotifications)->toHaveCount(1);

    $notification->markAsRead();

    expect($user->fresh()->unreadNotifications)->toHaveCount(0)
        ->and(Notification::query()->read()->count())->toBe(1);
});

it('records audit entries without secrets and never changes them', function () {
    $admin = User::factory()->admin()->create();
    $consultation = Consultation::factory()->create();

    $entry = app(AuditLogger::class)->log(
        'user.updated',
        entity: $consultation,
        user: $admin,
        oldValues: ['name' => 'Old', 'password' => 'secret-hash'],
        newValues: ['name' => 'New', 'nested' => ['remember_token' => 'abc', 'keep' => 1]],
    );

    expect($entry->user->is($admin))->toBeTrue()
        ->and($admin->auditLogs->pluck('id')->all())->toBe([$entry->id])
        ->and($entry->entity->is($consultation))->toBeTrue()
        ->and($entry->old_values)->toBe(['name' => 'Old'])
        ->and($entry->new_values)->toBe(['name' => 'New', 'nested' => ['keep' => 1]]);

    expect(fn () => $entry->update(['action' => 'tampered']))->toThrow(LogicException::class)
        ->and(fn () => $entry->delete())->toThrow(LogicException::class)
        ->and(AuditLog::query()->value('action'))->toBe('user.updated');
});
