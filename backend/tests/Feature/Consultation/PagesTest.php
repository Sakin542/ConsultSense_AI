<?php

use App\Models\Comment;
use App\Models\Consultation;
use App\Models\User;
use App\Notifications\SystemNotification;
use Illuminate\Support\Facades\Http;

it('loads every administrator list', function (string $uri) {
    Http::fake(['*' => Http::response(['version' => 'test', 'metrics' => [], 'history' => []])]);
    $consultation = Consultation::factory()->create();
    Comment::factory()->for($consultation)->create();

    $this->actingAs(User::factory()->admin()->create())->getJson('/api/v1/admin/'.str_replace('{id}', (string) $consultation->id, $uri))->assertOk();
})->with(['dashboard', 'consultations', 'consultations?status=published', 'consultations/{id}', 'consultations/{id}/ai-reports', 'comments', 'comments?needs_review=1',
    'replies', 'questions', 'suggestions', 'alerts?status=open', 'topics', 'models', 'audit-logs?action=user', 'system', 'users']);

it('shows a citizen their own activity', function () {
    $citizen = User::factory()->create();
    Comment::factory()->for($citizen)->for($consultation = Consultation::factory()->create())->create(['content' => 'My comment']);
    $citizen->notify(new SystemNotification('comment_approved', 'Published', 'It is online', '/consultations/1'));
    $this->actingAs($citizen);

    $this->postJson("/api/v1/consultations/{$consultation->id}/save")->assertOk();
    $this->getJson("/api/v1/consultations/{$consultation->id}")->assertJsonPath('data.saved', true);
    $this->getJson('/api/v1/dashboard/citizen')->assertOk()->assertJsonPath('data.unread', 1);
    $this->getJson('/api/v1/my/comments')->assertOk()->assertJsonPath('data.comments.0.text', 'My comment');
    $this->getJson('/api/v1/my/contributions')->assertOk();
    $this->getJson('/api/v1/notifications')->assertOk()->assertJsonPath('data.notifications.0.title', 'Published');
    $this->postJson('/api/v1/notifications/read')->assertOk();
    $this->getJson('/api/v1/dashboard/citizen')->assertJsonPath('data.unread', 0);
});

it('loads the public pages for guests', function (string $uri) {
    $this->getJson("/api/v1/{$uri}")->assertOk();
})->with(['categories', 'consultations', 'transparency', 'live']);
