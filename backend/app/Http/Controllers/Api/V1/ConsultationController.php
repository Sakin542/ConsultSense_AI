<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ListConsultationsRequest;
use App\Http\Resources\Api\V1\ConsultationResource;
use App\Models\Consultation;
use App\Models\ConsultationDocument;
use App\Services\AiClient;
use App\Services\AnalyticsService;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ConsultationController extends Controller
{
    public function __construct(private readonly AnalyticsService $analytics) {}

    /** GET /consultations?search=&category_id=&status=&saved=&page=&per_page= */
    public function index(ListConsultationsRequest $request): JsonResponse
    {
        $user = $request->user('sanctum');
        $f = $request->validated();
        $page = Consultation::query()->visibleTo($user)->with('category:id,name')
            ->when($f['search'] ?? null, function (Builder $q, string $term): void {
                $like = '%'.addcslashes($term, '%_\\').'%';
                $q->where(fn (Builder $w) => $w->where('title', 'like', $like)->orWhere('summary', 'like', $like)
                    ->orWhere('description', 'like', $like)->orWhere('organization', 'like', $like)
                    ->orWhereHas('comments', fn (Builder $c) => $c->approved()->whereHas('topics', fn (Builder $t) => $t->where('name', 'like', $like))));
            })
            ->when($f['category_id'] ?? null, fn (Builder $q, $id) => $q->where('consultation_category_id', $id))
            ->when($f['status'] ?? null, fn (Builder $q, $status) => $q->where('status', $status))
            ->when($request->boolean('saved'), fn (Builder $q) => $q->whereHas('savedBy', fn (Builder $s) => $s->whereKey($user?->id)))
            ->orderByRaw("status = 'published' DESC")->latest('start_date')->latest('id')
            ->paginate($request->integer('per_page', 50));

        $stats = $this->analytics->statsFor($page->pluck('id')->all());

        return ApiResponse::success([
            'consultations' => $page->getCollection()->map(fn (Consultation $c) => (new ConsultationResource($c))->withStats($stats[$c->id] ?? null)),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'per_page' => $page->perPage(), 'total' => $page->total()],
        ], 'Consultations retrieved.');
    }

    /** GET /consultations/{id} */
    public function show(Request $request, int $consultation): JsonResponse
    {
        $user = $request->user('sanctum');
        $found = $this->find($request, $consultation, ['category:id,name', 'questions' => fn ($q) => $q->where('status', 'active'), 'documents', 'outcome', 'approvedReport']);

        return ApiResponse::success([
            'consultation' => (new ConsultationResource($found))->withStats($this->analytics->statsFor([$found->id])->first()),
            'saved' => $user ? $found->savedBy()->whereKey($user->id)->exists() : false,
            'outcome' => $found->outcome?->published_at ? [
                'summary' => $found->outcome->summary,
                'changes' => $found->outcome->policy_changes,
                'publishedAt' => $found->outcome->published_at->toIso8601String(),
            ] : null,
            // Only a report that a person approved is ever public.
            'report' => $found->approvedReport ? [
                'content' => $found->approvedReport->content,
                'commentCount' => $found->approvedReport->comment_count,
                'reviewedAt' => $found->approvedReport->reviewed_at?->toIso8601String(),
            ] : null,
            'answeredQuestions' => $found->citizenQuestions()->where('status', 'answered')->latest('answered_at')->limit(20)->get()
                ->map(fn ($q) => ['id' => $q->id, 'question' => $q->content, 'answer' => $q->answer]),
        ], 'Consultation retrieved.');
    }

    /** GET /consultations/{id}/plain-summary: the policy in everyday English and Bengali. */
    public function plainSummary(Request $request, int $consultation, AiClient $ai): JsonResponse
    {
        $found = $this->find($request, $consultation);
        $text = $found->aiContext(50000);

        return ApiResponse::success(Cache::remember(
            'plain:'.md5($text), now()->addWeek(), fn () => $ai->plainLanguage($found->title, $text),
        ));
    }

    /** GET /documents/{document} */
    public function document(Request $request, ConsultationDocument $document): StreamedResponse
    {
        $this->find($request, $document->consultation_id);

        return Storage::disk('local')->download($document->path, $document->name);
    }

    /**
     * @param  array<int|string, mixed>  $with
     */
    private function find(Request $request, int $id, array $with = []): Consultation
    {
        return Consultation::query()->visibleTo($request->user('sanctum'))->with($with)->findOrFail($id);
    }
}
