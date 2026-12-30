<?php

use App\Enums\CommentStatus;
use App\Jobs\AnalyzeComment;
use App\Models\Comment;
use App\Models\CommentReply;
use App\Models\Consultation;
use App\Models\User;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    Queue::fake([AnalyzeComment::class]);
    $this->citizen = User::factory()->create();
    $this->consultation = Consultation::factory()->create();
});

it('holds a new comment for approval and queues its analysis', function () {
    $this->actingAs($this->citizen)
        ->postJson('/api/v1/comments', ['consultation_id' => $this->consultation->id, 'text' => 'The fare is too high', 'consent' => true])
        ->assertCreated()
        ->assertJsonPath('data.comment.status', 'pending')
        ->assertJsonPath('data.comment.sentiment', null);

    Queue::assertPushedOn('ai', AnalyzeComment::class);
    $this->app['auth']->forgetGuards();
    $this->getJson("/api/v1/comments?consultation_id={$this->consultation->id}")->assertJsonCount(0, 'data.comments');
});

it('needs consent, a verified account and an open consultation', function () {
    $input = ['consultation_id' => $this->consultation->id, 'text' => 'The fare is too high', 'consent' => true];

    $this->actingAs($this->citizen)->postJson('/api/v1/comments', [...$input, 'consent' => false])->assertUnprocessable()->assertJsonValidationErrors('consent');
    $this->postJson('/api/v1/comments', [...$input, 'status' => 'approved'])->assertUnprocessable();
    $this->postJson('/api/v1/comments', [...$input, 'consultation_id' => Consultation::factory()->closed()->create()->id])->assertUnprocessable();
    $this->actingAs(User::factory()->unverified()->create())->postJson('/api/v1/comments', $input)->assertForbidden();

    expect(Comment::query()->count())->toBe(0);
});

it('never reveals who wrote an anonymous comment', function () {
    $admin = User::factory()->admin()->create();
    $comment = Comment::factory()->for($this->consultation)->for($this->citizen)->anonymous()->create();
    CommentReply::factory()->for($comment)->for($this->citizen)->create(['status' => 'approved']);

    $this->getJson("/api/v1/comments?consultation_id={$this->consultation->id}")
        ->assertJsonPath('data.comments.0.author', 'Anonymous')
        ->assertJsonPath('data.comments.0.thread.0.author', 'Anonymous')
        ->assertDontSee($this->citizen->name);
    $this->actingAs($admin)->getJson('/api/v1/admin/comments')->assertOk()->assertDontSee($this->citizen->name);
    expect($this->get('/api/v1/admin/comments/export')->streamedContent())->not->toContain($this->citizen->name);
});

it('sends an edited comment back to moderation', function () {
    $comment = Comment::factory()->for($this->consultation)->for($this->citizen)->create();

    $this->actingAs($this->citizen)->putJson("/api/v1/comments/{$comment->id}", ['text' => 'A different opinion'])->assertOk();

    expect($comment->fresh()->status)->toBe(CommentStatus::Pending);
    Queue::assertPushed(AnalyzeComment::class);
});

it('lets people change only their own comments', function () {
    $comment = Comment::factory()->for($this->consultation)->create();

    $this->actingAs($this->citizen)->putJson("/api/v1/comments/{$comment->id}", ['text' => 'Changed by someone'])->assertForbidden();
    $this->deleteJson("/api/v1/comments/{$comment->id}")->assertForbidden();
});

it('publishes staff replies at once and holds citizen replies', function () {
    $comment = Comment::factory()->for($this->consultation)->for($this->citizen)->create();

    $this->actingAs(User::factory()->create())->postJson("/api/v1/comments/{$comment->id}/replies", ['text' => 'I agree'])
        ->assertCreated()->assertJsonPath('data.reply.status', 'pending');
    expect($this->citizen->notifications()->count())->toBe(0);

    $this->actingAs(User::factory()->admin()->create())->postJson("/api/v1/comments/{$comment->id}/replies", ['text' => 'Thank you'])
        ->assertCreated()->assertJsonPath('data.reply.author', 'Consultation team');
    expect($this->citizen->notifications()->first()->data['kind'])->toBe('comment_reply');
});

it('accepts one open report per person', function () {
    $comment = Comment::factory()->for($this->consultation)->create();
    $report = fn () => $this->actingAs($this->citizen)->postJson("/api/v1/comments/{$comment->id}/report", ['reason' => 'spam']);

    $report()->assertCreated();
    $report()->assertConflict();
});

it('records a moderation decision, tells the author and allows undoing it', function () {
    $comment = Comment::factory()->for($this->consultation)->for($this->citizen)->pending()->create();
    $moderate = fn (array $input) => $this->actingAs(User::factory()->admin()->create())->postJson("/api/v1/admin/comments/{$comment->id}/moderate", $input);

    $moderate(['action' => 'reject'])->assertUnprocessable();
    $moderate(['action' => 'reject', 'reason' => 'Contains a phone number'])->assertOk();
    expect($comment->fresh()->status)->toBe(CommentStatus::Rejected)
        ->and($this->citizen->notifications()->first()->data['message'])->toBe('Contains a phone number');

    $moderate(['action' => 'restore'])->assertOk();
    expect($comment->fresh()->status)->toBe(CommentStatus::Approved)
        ->and($comment->moderations()->count())->toBe(2);
    $this->assertDatabaseHas('audit_logs', ['action' => 'comment.reject']);
});

it('refuses moderation to citizens', function () {
    $comment = Comment::factory()->for($this->consultation)->pending()->create();

    $this->actingAs($this->citizen)->postJson("/api/v1/admin/comments/{$comment->id}/moderate", ['action' => 'approve'])->assertForbidden();
});

it('exports comments without letting a spreadsheet run them', function () {
    Comment::factory()->for($this->consultation)->create(['content' => '=HYPERLINK("http://evil.example")']);

    $csv = $this->actingAs(User::factory()->admin()->create())->get('/api/v1/admin/comments/export?format=csv')->assertOk()->streamedContent();
    expect($csv)->toContain("'=HYPERLINK");
    $this->assertDatabaseHas('audit_logs', ['action' => 'comments.exported']);
});

it('deletes an account but keeps published comments without a name', function () {
    $published = Comment::factory()->for($this->consultation)->for($this->citizen)->create();
    $pending = Comment::factory()->for($this->consultation)->for($this->citizen)->pending()->create();
    $email = $this->citizen->email;
    $this->citizen->forceFill(['password' => STRONG_PASSWORD])->save();
    $delete = fn (string $password) => fromFrontend()->actingAs($this->citizen)->deleteJson('/api/v1/account', ['password' => $password]);

    $delete('wrong')->assertUnprocessable();
    $delete(STRONG_PASSWORD)->assertOk();

    $this->assertDatabaseMissing('users', ['email' => $email]);
    $this->assertSoftDeleted($pending);
    expect($published->fresh()->is_anonymous)->toBeTrue();
});

it('gives people a copy of their own data only', function () {
    Comment::factory()->for($this->consultation)->for($this->citizen)->create(['content' => 'My own words']);
    Comment::factory()->for($this->consultation)->create(['content' => 'Somebody else']);

    $this->actingAs($this->citizen)->getJson('/api/v1/my/data')->assertOk()->assertSee('My own words')->assertDontSee('Somebody else');
});
