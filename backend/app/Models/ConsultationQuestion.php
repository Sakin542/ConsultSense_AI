<?php

namespace App\Models;

use App\Enums\QuestionType;
use App\Enums\RecordStatus;
use Database\Factories\ConsultationQuestionFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ConsultationQuestion extends Model
{
    /** @use HasFactory<ConsultationQuestionFactory> */
    use HasFactory;

    /**
     * consultation_id is set through $consultation->questions()->create().
     *
     * @var list<string>
     */
    protected $fillable = [
        'question_text',
        'question_type',
        'options',
        'is_required',
        'display_order',
        'status',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'question_type' => QuestionType::class,
            'options' => 'array',
            'is_required' => 'boolean',
            'display_order' => 'integer',
            'status' => RecordStatus::class,
        ];
    }

    /**
     * @return BelongsTo<Consultation, $this>
     */
    public function consultation(): BelongsTo
    {
        return $this->belongsTo(Consultation::class);
    }

    /**
     * @return HasMany<QuestionResponse, $this>
     */
    public function responses(): HasMany
    {
        return $this->hasMany(QuestionResponse::class);
    }
}
