<?php

namespace App\Http\Resources\Api\V1;

use App\Enums\ConsultationStatus;
use App\Models\Consultation;
use App\Models\ConsultationDocument;
use App\Models\ConsultationQuestion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Field names are camelCase because the React pages were built on this shape.
 *
 * @mixin Consultation
 */
class ConsultationResource extends JsonResource
{
    /** Figures from AnalyticsService::statsFor(), set by the controller. */
    public ?object $stats = null;

    public function withStats(?object $stats): static
    {
        $this->stats = $stats;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $analysed = max(1, (int) $this->stats?->analysed);
        $closing = $this->status === ConsultationStatus::Published && $this->end_date?->isBetween(now(), now()->addDays(3));

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'category' => $this->category->name,
            'categoryId' => $this->consultation_category_id,
            'image' => $this->image,
            'status' => $closing ? 'closing' : $this->status->value,
            'acceptsComments' => $this->acceptsComments(),
            'visibility' => $this->visibility->value,
            'organization' => $this->organization,
            'startDate' => $this->start_date?->toDateString(),
            'endDate' => $this->end_date?->toDateString(),
            'summary' => $this->summary ?? mb_strimwidth($this->description, 0, 220, '…'),
            'description' => $this->description,
            'commentsCount' => (int) $this->stats?->comments,
            'participants' => (int) $this->stats?->participants,
            'languages' => ['English', 'বাংলা', 'Mixed'],
            'sentiment' => collect(['positive', 'neutral', 'negative', 'mixed'])
                ->mapWithKeys(fn (string $s) => [$s => (int) round(100 * (int) ($this->stats?->{$s} ?? 0) / $analysed)]),
            'topics' => $this->stats?->topics ?? [],
            $this->mergeWhen($this->relationLoaded('questions'), fn () => [
                'objectives' => $this->objectives,
                'policyText' => $this->policy_text,
                'questions' => $this->questions->map(fn (ConsultationQuestion $q) => [
                    'id' => $q->id,
                    'text' => $q->question_text,
                    'type' => $q->question_type->value,
                    'options' => $q->options ?? [],
                    'required' => $q->is_required,
                ]),
                'documents' => $this->documents->map(fn (ConsultationDocument $d) => [
                    'id' => $d->id,
                    'name' => $d->name,
                    'mimeType' => $d->mime_type,
                    'size' => $d->size,
                    'url' => route('api.v1.documents.show', $d, absolute: false),
                ]),
            ]),
        ];
    }
}
