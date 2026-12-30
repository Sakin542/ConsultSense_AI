<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\ConsultationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Admin\ChangeStatusRequest;
use App\Http\Requests\Api\V1\Admin\ListByStatusRequest;
use App\Http\Requests\Api\V1\Admin\SaveConsultationRequest;
use App\Http\Requests\Api\V1\Admin\SaveOutcomeRequest;
use App\Http\Requests\Api\V1\Admin\StoreDocumentRequest;
use App\Http\Resources\Api\V1\ConsultationResource;
use App\Models\Consultation;
use App\Models\ConsultationDocument;
use App\Models\ConsultationOutcome;
use App\Services\AnalyticsService;
use App\Services\AuditLogger;
use App\Services\ConsultationLifecycle;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ConsultationController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    /** GET /admin/consultations?status= */
    public function index(ListByStatusRequest $request, AnalyticsService $analytics): JsonResponse
    {
        $page = Consultation::query()->with('category:id,name')
            ->when($request->validated('status'), fn ($q, $status) => $q->where('status', $status))
            ->latest('id')->paginate($request->integer('per_page', 20));
        $stats = $analytics->statsFor($page->pluck('id')->all());

        return ApiResponse::success([
            'consultations' => $page->getCollection()->map(fn (Consultation $c) => [
                ...(new ConsultationResource($c))->withStats($stats[$c->id] ?? null)->resolve(),
                'status' => $c->status->value,
                'next' => array_column($c->status->next(), 'value'),
            ]),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'per_page' => $page->perPage(), 'total' => $page->total()],
        ]);
    }

    /** GET /admin/consultations/{consultation} */
    public function show(Consultation $consultation): JsonResponse
    {
        $consultation->load(['category:id,name', 'questions', 'documents', 'outcome']);

        return ApiResponse::success([
            'consultation' => [...(new ConsultationResource($consultation))->resolve(), 'status' => $consultation->status->value],
            'next' => array_column($consultation->status->next(), 'value'),
            'outcome' => $consultation->outcome ? ['summary' => $consultation->outcome->summary, 'changes' => $consultation->outcome->policy_changes, 'publishedAt' => $consultation->outcome->published_at] : null,
        ]);
    }

    /** POST /admin/consultations : always starts as a draft. */
    public function store(SaveConsultationRequest $request): JsonResponse
    {
        $consultation = DB::transaction(function () use ($request): Consultation {
            $data = $this->attributes($request);
            $consultation = new Consultation([...$data, 'slug' => $this->slug($data['title'])]);
            $consultation->creator()->associate($request->user());
            $consultation->save();
            $this->syncQuestions($consultation, $request->validated('questions'));
            $this->audit->log('consultation.created', $consultation, newValues: Arr::except($data, ['description', 'policy_text']));

            return $consultation;
        });

        return ApiResponse::created(['id' => $consultation->id], 'Draft saved.');
    }

    /** PUT /admin/consultations/{consultation} */
    public function update(SaveConsultationRequest $request, Consultation $consultation): JsonResponse
    {
        abort_if(in_array($consultation->status, [ConsultationStatus::OutcomePublished, ConsultationStatus::Archived], true), 409, 'A finished consultation cannot be changed.');

        DB::transaction(function () use ($request, $consultation): void {
            $consultation->fill($this->attributes($request));
            $changed = $consultation->getDirty();
            $old = Arr::only($consultation->getRawOriginal(), array_keys($changed));
            abort_if($consultation->start_date && $consultation->end_date && $consultation->end_date->lt($consultation->start_date), 422, 'The end date must be after the start date.');
            $consultation->save();
            $this->syncQuestions($consultation, $request->validated('questions'));

            if ($changed) {
                $this->audit->log('consultation.updated', $consultation, oldValues: $old, newValues: $changed);
            }
        });

        return ApiResponse::success(['id' => $consultation->id], 'Consultation updated.');
    }

    /** DELETE /admin/consultations/{consultation} : only before publication. Published ones are archived. */
    public function destroy(Consultation $consultation): JsonResponse
    {
        abort_unless(in_array($consultation->status, [ConsultationStatus::Draft, ConsultationStatus::Review], true), 409, 'A published consultation is part of the public record. Archive it instead.');
        $consultation->delete();
        $this->audit->log('consultation.deleted', $consultation);

        return ApiResponse::success(message: 'Consultation deleted.');
    }

    /** POST /admin/consultations/{consultation}/status */
    public function status(ChangeStatusRequest $request, Consultation $consultation, ConsultationLifecycle $lifecycle): JsonResponse
    {
        $lifecycle->move($consultation->load('outcome'), ConsultationStatus::from($request->validated('status')), $request->user());

        return ApiResponse::success(['status' => $consultation->status->value, 'next' => array_column($consultation->status->next(), 'value')], 'Status updated.');
    }

    /** PUT /admin/consultations/{consultation}/outcome */
    public function outcome(SaveOutcomeRequest $request, Consultation $consultation): JsonResponse
    {
        abort_unless(in_array($consultation->status, [ConsultationStatus::Closed, ConsultationStatus::Analysis], true), 409, 'Write the outcome after the consultation closes and before it is published.');
        ConsultationOutcome::query()->updateOrCreate(['consultation_id' => $consultation->id], [
            'summary' => $request->validated('summary'), 'policy_changes' => $request->validated('changes'), 'created_by' => $request->user()->id,
        ]);
        $this->audit->log('consultation.outcome', $consultation, newValues: $request->validated());

        return ApiResponse::success(message: 'Outcome saved. It becomes public when you publish it.');
    }

    /** POST /admin/consultations/{consultation}/documents */
    public function addDocument(StoreDocumentRequest $request, Consultation $consultation): JsonResponse
    {
        $file = $request->file('file');
        // Random name on a private disk: the original name is only a label.
        $document = new ConsultationDocument([
            'name' => Str::limit(str_replace(['/', '\\'], '-', $request->validated('name') ?: $file->getClientOriginalName()), 250, ''),
            'path' => $file->store("consultations/{$consultation->id}", 'local'),
            'mime_type' => $file->getMimeType(),
            'size' => $file->getSize(),
        ]);
        $document->forceFill(['consultation_id' => $consultation->id, 'uploaded_by' => $request->user()->id])->save();
        $this->audit->log('consultation.document_added', $consultation, newValues: ['name' => $document->name]);

        return ApiResponse::created(['id' => $document->id, 'name' => $document->name], 'Document uploaded.');
    }

    /** DELETE /admin/documents/{document} */
    public function removeDocument(ConsultationDocument $document): JsonResponse
    {
        $document->delete();
        Storage::disk('local')->delete($document->path);
        $this->audit->log('consultation.document_removed', $document, oldValues: ['name' => $document->name]);

        return ApiResponse::success(message: 'Document removed.');
    }

    /**
     * @return array<string, mixed>
     */
    private function attributes(SaveConsultationRequest $request): array
    {
        $data = $request->safe()->except(['questions', 'category_id']);

        if ($request->has('category_id')) {
            $data['consultation_category_id'] = $request->integer('category_id');
        }

        // A plain date means the whole day.
        if (isset($data['end_date']) && strlen($data['end_date']) === 10) {
            $data['end_date'] .= ' 23:59:59';
        }

        return $data;
    }

    private function slug(string $title): string
    {
        return Str::limit(Str::slug($title) ?: 'consultation', 200, '').'-'.Str::lower(Str::random(6));
    }

    /**
     * Updates listed questions, adds new ones, and removes the rest. Answered questions are only switched off.
     *
     * @param  list<array<string, mixed>>|null  $questions  null leaves them alone
     */
    private function syncQuestions(Consultation $consultation, ?array $questions): void
    {
        if ($questions === null) {
            return;
        }

        $kept = [];
        foreach (array_values($questions) as $order => $question) {
            $existing = isset($question['id']) ? $consultation->questions()->findOrFail($question['id']) : null;
            $fields = [...Arr::except($question, 'id'), 'display_order' => $order, 'status' => 'active'];
            $existing?->update($fields);
            $kept[] = ($existing ?? $consultation->questions()->create($fields))->id;
        }

        $removed = $consultation->questions()->whereNotIn('id', $kept)->get();
        foreach ($removed as $question) {
            $question->responses()->exists() ? $question->update(['status' => 'inactive']) : $question->delete();
        }
    }
}
