<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\QuestionType;
use App\Enums\SuggestionSource;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreResponsesRequest;
use App\Http\Requests\Api\V1\StoreSuggestionRequest;
use App\Models\Consultation;
use App\Models\QuestionResponse;
use App\Models\Suggestion;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ParticipationController extends Controller
{
    /** POST /consultations/{consultation}/save */
    public function save(Request $request, int $consultation): JsonResponse
    {
        $found = Consultation::query()->visibleTo($request->user())->findOrFail($consultation);
        $request->user()->savedConsultations()->syncWithoutDetaching([$found->id]);

        return ApiResponse::success(['saved' => true], 'Saved. We will tell you before it closes.');
    }

    /** DELETE /consultations/{consultation}/save */
    public function unsave(Request $request, int $consultation): JsonResponse
    {
        $request->user()->savedConsultations()->detach($consultation);

        return ApiResponse::success(['saved' => false], 'Removed from your saved consultations.');
    }

    /** POST /consultations/{consultation}/suggestions */
    public function suggest(StoreSuggestionRequest $request, int $consultation): JsonResponse
    {
        $found = $this->open($request, $consultation);
        $suggestion = new Suggestion([...$request->validated(), 'source' => SuggestionSource::Citizen]);
        $suggestion->forceFill(['consultation_id' => $found->id, 'user_id' => $request->user()->id])->save();

        return ApiResponse::created(message: 'Thank you. Your suggestion was sent to the consultation team.');
    }

    /** POST /consultations/{consultation}/responses : answers to the consultation's own questions. */
    public function respond(StoreResponsesRequest $request, int $consultation): JsonResponse
    {
        $found = $this->open($request, $consultation);
        $questions = $found->questions()->where('status', 'active')->get()->keyBy('id');
        $answers = collect($request->validated('answers'))->pluck('answer', 'question_id');
        $errors = [];

        foreach ($answers as $id => $answer) {
            $question = $questions[$id] ?? null;
            $valid = $question && match ($question->question_type) {
                QuestionType::SingleChoice => in_array($answer, $question->options ?? [], true),
                QuestionType::MultipleChoice => is_array($answer) && array_diff($answer, $question->options ?? []) === [],
                QuestionType::Rating => is_int($answer) && $answer >= 1 && $answer <= 5,
                QuestionType::YesNo => is_bool($answer),
                QuestionType::Text, QuestionType::Textarea => is_string($answer) && mb_strlen($answer) <= 5000,
            };

            if (! $valid) {
                $errors["answers.{$id}"] = ['This answer does not fit the question.'];
            }
        }

        foreach ($questions->where('is_required', true) as $question) {
            if (in_array($answers[$question->id] ?? null, [null, '', []], true)) {
                $errors["answers.{$question->id}"] = ['Please answer this question.'];
            }
        }

        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        DB::transaction(fn () => $answers->each(fn ($answer, $id) => QuestionResponse::query()->updateOrCreate(
            ['consultation_question_id' => $id, 'user_id' => $request->user()->id], ['answer' => $answer],
        )));

        return ApiResponse::success(message: 'Your answers were saved.');
    }

    private function open(Request $request, int $id): Consultation
    {
        $found = Consultation::query()->visibleTo($request->user())->findOrFail($id);
        abort_unless($found->acceptsComments(), 409, 'This consultation is not open for participation.');

        return $found;
    }
}
