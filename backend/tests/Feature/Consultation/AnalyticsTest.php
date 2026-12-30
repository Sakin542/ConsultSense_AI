<?php

use App\Models\AuditLog;
use App\Models\Comment;
use App\Models\Consultation;
use App\Models\Topic;
use App\Models\User;
use App\Services\AnalyticsService;

function analysed(Consultation $consultation, string $sentiment, array $user = [], array $comment = [], array $details = []): Comment
{
    $made = Comment::factory()->for($consultation)->for(User::factory()->create($user))->create($comment);
    $made->insight()->create([
        'language' => 'en', 'sentiment' => $sentiment, 'sentiment_score' => 0, 'confidence' => 0.9, 'emotion' => 'anger', 'opinion' => 'complaint',
        'priority' => 'normal', 'priority_score' => 30, 'details' => ['concerns' => [['type' => 'cost']], 'aspects' => [['aspect' => 'Transport', 'sentiment' => $sentiment]], 'entities' => [['text' => 'Dhaka', 'type' => 'location']], ...$details],
    ]);

    return $made;
}

beforeEach(function () {
    $this->consultation = Consultation::factory()->create();
    $this->admin = User::factory()->admin()->create();
});

it('counts sentiment without rejected comments', function () {
    analysed($this->consultation, 'negative');
    analysed($this->consultation, 'negative');
    analysed($this->consultation, 'positive');
    analysed($this->consultation, 'positive', comment: ['status' => 'rejected']);

    $this->actingAs($this->admin)->getJson('/api/v1/admin/analytics')->assertOk()
        ->assertJsonPath('data.kpis.comments', 3)
        ->assertJsonPath('data.sentimentSplit.1', ['key' => 'negative', 'name' => 'Negative', 'value' => 67, 'count' => 2])
        ->assertJsonPath('data.concerns.0', ['text' => 'Cost', 'count' => 3])
        ->assertJsonPath('data.trend.13.negative', 2);
});

it('shows the public only approved comments on public consultations', function () {
    analysed($this->consultation, 'positive')->topics()->attach(Topic::factory()->create(['name' => 'Fares']));
    analysed($this->consultation, 'negative', comment: ['status' => 'pending']);
    analysed(Consultation::factory()->create(['visibility' => 'private']), 'negative');

    $this->getJson('/api/v1/transparency')->assertOk()->assertJsonPath('data.kpis.comments', 1)->assertJsonPath('data.kpis.consultations', 1);
    $this->getJson("/api/v1/consultations/{$this->consultation->id}")->assertJsonPath('data.consultation.sentiment.positive', 100)
        ->assertJsonPath('data.consultation.topics', ['Fares']);
});

it('hides groups that are small enough to identify someone', function () {
    config(['consultsense.min_group' => 3]);
    foreach (range(1, 3) as $i) {
        analysed($this->consultation, 'negative', ['district' => 'Dhaka', 'stakeholder_type' => 'student']);
    }
    analysed($this->consultation, 'positive', ['district' => 'Sylhet', 'stakeholder_type' => 'farmer']);

    $this->actingAs($this->admin)->getJson('/api/v1/admin/analytics/details')->assertOk()
        ->assertJsonPath('data.districts.groups.0.name', 'Dhaka')
        ->assertJsonCount(1, 'data.districts.groups')
        ->assertJsonPath('data.districts.suppressed', 0)
        ->assertJsonPath('data.entities.0.name', 'Dhaka')
        ->assertDontSee('Sylhet')->assertDontSee('Farmer');
});

it('groups the trend by week and month', function (string $period, string $expected) {
    $this->travelTo('2026-03-31 12:00:00');
    analysed($this->consultation, 'positive', comment: ['submitted_at' => '2026-02-28 10:00:00']);

    $row = collect(app(AnalyticsService::class)->trend([], $period, 6))->firstWhere('total', 1);
    expect($row['date'])->toBe($expected);
})->with([['week', '2026-02-23'], ['month', '2026-02-01']]);

it('compares consultations and measures topic growth', function () {
    $topic = Topic::factory()->create(['name' => 'Fares']);
    foreach (range(1, 6) as $i) {
        analysed($this->consultation, 'negative')->topics()->attach($topic);
    }
    $other = Consultation::factory()->create();

    $this->actingAs($this->admin)->getJson("/api/v1/admin/analytics/compare?ids[]={$this->consultation->id}&ids[]={$other->id}")->assertOk()
        ->assertJsonCount(2, 'data.consultations')
        ->assertJsonPath('data.consultations.0.topics.0.emerging', true)
        ->assertJsonPath('data.consultations.1.kpis.comments', 0);
});

it('filters comments by AI label', function () {
    analysed($this->consultation, 'negative');
    analysed($this->consultation, 'positive');

    $this->actingAs($this->admin)->getJson('/api/v1/admin/comments?sentiment=negative&priority=normal&sort=priority')->assertJsonCount(1, 'data.comments');
    $this->getJson('/api/v1/admin/comments?sentiment=angry')->assertUnprocessable();
});

it('names the person behind each audit entry', function () {
    AuditLog::factory()->for($this->admin)->create(['action' => 'user.updated']);

    $this->actingAs($this->admin)->getJson('/api/v1/admin/audit-logs')->assertOk()->assertJsonPath('data.logs.0.user', $this->admin->name);
});

it('refuses analytics to citizens', function (string $uri) {
    $this->actingAs(User::factory()->create())->getJson("/api/v1/admin/{$uri}")->assertForbidden();
})->with(['analytics', 'analytics/details', 'comments', 'comments/export', 'audit-logs', 'system', 'models', 'alerts', 'questions', 'suggestions']);
