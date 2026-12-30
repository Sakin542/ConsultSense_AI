<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuestionResponse extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = ['consultation_question_id', 'user_id', 'answer'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'answer' => 'array',
        ];
    }

    /**
     * @return BelongsTo<ConsultationQuestion, $this>
     */
    public function question(): BelongsTo
    {
        return $this->belongsTo(ConsultationQuestion::class, 'consultation_question_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
