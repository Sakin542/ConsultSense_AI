<?php

use App\Enums\ConsultationStatus;
use App\Models\Comment;
use App\Models\Consultation;
use App\Models\ConsultationCategory;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
});

function consultationInput(array $overrides = []): array
{
    return [
        'title' => 'Bus fare reform',
        'description' => 'A proposal to change how bus fares are calculated.',
        'category_id' => ConsultationCategory::factory()->create()->id,
        'start_date' => now()->toDateString(),
        'end_date' => now()->addMonth()->toDateString(),
        'questions' => [['question_text' => 'Is the fare fair?', 'question_type' => 'yes_no']],
        ...$overrides,
    ];
}

it('saves a new consultation as a draft that only admins can open', function () {
    $id = $this->actingAs($this->admin)->postJson('/api/v1/admin/consultations', consultationInput())->assertCreated()->json('data.id');

    $this->getJson("/api/v1/admin/consultations/{$id}")->assertOk()
        ->assertJsonPath('data.consultation.status', 'draft')
        ->assertJsonPath('data.consultation.questions.0.text', 'Is the fare fair?');

    $this->actingAs(User::factory()->create())->getJson("/api/v1/consultations/{$id}")->assertNotFound();
});

it('refuses consultation management to citizens', function () {
    $this->actingAs(User::factory()->create())->postJson('/api/v1/admin/consultations', consultationInput())->assertForbidden();
});

it('rejects an end date before the start date', function () {
    $this->actingAs($this->admin)
        ->postJson('/api/v1/admin/consultations', consultationInput(['end_date' => now()->subDay()->toDateString()]))
        ->assertUnprocessable()->assertJsonValidationErrors('end_date');
});

it('follows the lifecycle in order and tells citizens when it opens', function () {
    $citizen = User::factory()->create();
    $consultation = Consultation::factory()->draft()->create();
    $move = fn (string $to) => $this->actingAs($this->admin)->postJson("/api/v1/admin/consultations/{$consultation->id}/status", ['status' => $to]);

    $move('published')->assertUnprocessable();
    $move('review')->assertOk();
    $move('published')->assertOk()->assertJsonPath('data.next', ['closed']);
    $move('closed')->assertOk();
    $move('analysis')->assertOk();
    $move('outcome_published')->assertUnprocessable();

    $this->putJson("/api/v1/admin/consultations/{$consultation->id}/outcome", [
        'summary' => 'Student fares were lowered.',
        'changes' => [['issue' => 'Student fares', 'decision' => 'accepted', 'reason' => 'Raised often.']],
    ])->assertOk();
    $move('outcome_published')->assertOk();

    expect($citizen->notifications()->pluck('data')->pluck('kind')->all())->toBe(['consultation_published']);
    $this->getJson("/api/v1/consultations/{$consultation->id}")->assertJsonPath('data.outcome.changes.0.decision', 'accepted');
    $this->getJson('/api/v1/transparency')->assertJsonPath('data.outcomes.0.consultationId', $consultation->id);
});

it('deletes drafts but not published consultations', function () {
    $draft = Consultation::factory()->draft()->create();
    $published = Consultation::factory()->create();

    $this->actingAs($this->admin)->deleteJson("/api/v1/admin/consultations/{$draft->id}")->assertOk();
    $this->deleteJson("/api/v1/admin/consultations/{$published->id}")->assertConflict();
    $this->assertSoftDeleted($draft);
});

it('hides registered-only consultations from guests', function () {
    $consultation = Consultation::factory()->create(['visibility' => 'registered']);

    $this->getJson("/api/v1/consultations/{$consultation->id}")->assertNotFound();
    $this->getJson("/api/v1/comments?consultation_id={$consultation->id}")->assertNotFound();
    $this->actingAs(User::factory()->create())->getJson("/api/v1/consultations/{$consultation->id}")->assertOk();
});

it('searches by title and treats wildcards as text', function () {
    Consultation::factory()->create(['title' => 'Metro 100% electric']);
    Consultation::factory()->create(['title' => 'River cleaning']);

    $this->getJson('/api/v1/consultations?search='.urlencode('100%'))->assertJsonCount(1, 'data.consultations');
    $this->getJson('/api/v1/consultations?search=%25')->assertJsonCount(1, 'data.consultations');
});

it('stores documents privately and serves them only with the consultation', function () {
    Storage::fake('local');
    $consultation = Consultation::factory()->draft()->create();
    $file = UploadedFile::fake()->createWithContent('plan.txt', 'The plan');

    $id = $this->actingAs($this->admin)->postJson("/api/v1/admin/consultations/{$consultation->id}/documents", ['file' => $file])->assertCreated()->json('data.id');
    $this->get("/api/v1/documents/{$id}")->assertOk()->assertDownload('plan.txt');
    $this->app['auth']->forgetGuards();
    $this->actingAs(User::factory()->create())->getJson("/api/v1/documents/{$id}")->assertNotFound();
});

it('refuses scripts disguised as documents', function () {
    Storage::fake('local');
    $consultation = Consultation::factory()->draft()->create();
    // A fake file reports the type its name suggests, so this needs a real one.
    file_put_contents($path = tempnam(sys_get_temp_dir(), 'doc'), '<?php echo 1;');
    $file = new UploadedFile($path, 'plan.pdf', test: true);

    $this->actingAs($this->admin)->postJson("/api/v1/admin/consultations/{$consultation->id}/documents", ['file' => $file])->assertUnprocessable();
});

it('closes ended consultations and reminds participants once before the end', function () {
    $ended = Consultation::factory()->create(['end_date' => now()->subHour()]);
    $ending = Consultation::factory()->create(['end_date' => now()->addDay()]);
    $participant = Comment::factory()->for($ending)->create()->user;

    $this->artisan('consultations:tick')->assertSuccessful();
    $this->artisan('consultations:tick')->assertSuccessful();

    expect($ended->fresh()->status)->toBe(ConsultationStatus::Closed)
        ->and($participant->notifications()->count())->toBe(1);
});

it('checks answers against the question type', function (mixed $answer, int $status) {
    $consultation = Consultation::factory()->create();
    $question = $consultation->questions()->create(['question_text' => 'Rate the plan', 'question_type' => 'rating', 'is_required' => true]);

    $this->actingAs(User::factory()->create())
        ->postJson("/api/v1/consultations/{$consultation->id}/responses", ['answers' => [['question_id' => $question->id, 'answer' => $answer]]])
        ->assertStatus($status);
})->with(['valid' => [4, 200], 'too high' => [6, 422], 'text' => ['good', 422], 'empty' => [null, 422]]);
