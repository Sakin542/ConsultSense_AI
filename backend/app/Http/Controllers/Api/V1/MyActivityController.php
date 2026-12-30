<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\PageRequest;
use App\Http\Resources\Api\V1\CommentResource;
use App\Http\Resources\Api\V1\UserResource;
use App\Models\CitizenQuestion;
use App\Models\Comment;
use App\Models\CommentReply;
use App\Models\Notification;
use App\Models\QuestionResponse;
use App\Models\Suggestion;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MyActivityController extends Controller
{
    /** GET /dashboard/citizen */
    public function dashboard(Request $request): JsonResponse
    {
        $user = $request->user();
        $month = now()->startOfMonth();
        $replies = fn () => CommentReply::query()->approved()->where('user_id', '!=', $user->id)->whereHas('comment', fn ($q) => $q->where('user_id', $user->id));
        $participated = fn () => $user->comments()->distinct()->toBase();

        return ApiResponse::success([
            'stats' => [
                'participated' => ['value' => $participated()->count('consultation_id'), 'thisMonth' => $participated()->where('submitted_at', '>=', $month)->count('consultation_id')],
                'feedback' => ['value' => $user->comments()->count(), 'thisMonth' => $user->comments()->where('submitted_at', '>=', $month)->count()],
                'replies' => ['value' => $replies()->count(), 'thisMonth' => $replies()->where('created_at', '>=', $month)->count()],
                'discussions' => [
                    'value' => $user->comments()->whereHas('consultation', fn ($q) => $q->openForFeedback())->distinct()->toBase()->count('consultation_id'),
                    'thisMonth' => $user->comments()->where('submitted_at', '>=', $month)->whereHas('consultation', fn ($q) => $q->openForFeedback())->distinct()->toBase()->count('consultation_id'),
                ],
            ],
            'unread' => $user->unreadNotifications()->count(),
            'activity' => $user->notifications()->limit(10)->get()->map(fn (Notification $n) => self::notification($n)),
        ], 'Dashboard retrieved.');
    }

    /** GET /my/comments */
    public function comments(PageRequest $request): JsonResponse
    {
        $page = $request->user()->comments()
            ->with(['user', 'consultation', 'insight', 'replies' => fn ($q) => $q->approved()->with('user')->oldest('id')])
            ->latest('id')->paginate($request->integer('per_page', 20));

        return ApiResponse::page($page, 'comments', CommentResource::class);
    }

    /** GET /my/contributions : the suggestions and questions found in, or sent with, this person's feedback. */
    public function contributions(Request $request): JsonResponse
    {
        return ApiResponse::success([
            'suggestions' => $request->user()->suggestions()->with('consultation:id,title')->latest('id')->limit(100)->get()
                ->map(fn (Suggestion $s) => ['id' => $s->id, 'text' => $s->content, 'status' => $s->status->value, 'consultation' => $s->consultation->title, 'consultationId' => $s->consultation_id]),
            'questions' => CitizenQuestion::query()->whereIn('comment_id', $request->user()->comments()->select('id'))->with('consultation:id,title')->latest('id')->limit(100)->get()
                ->map(fn (CitizenQuestion $q) => ['id' => $q->id, 'text' => $q->content, 'status' => $q->status, 'answer' => $q->answer, 'consultation' => $q->consultation->title, 'consultationId' => $q->consultation_id]),
        ]);
    }

    /** GET /my/data : everything stored about this person, as one JSON document. */
    public function export(Request $request): JsonResponse
    {
        $user = $request->user();

        return ApiResponse::success([
            'profile' => new UserResource($user),
            'comments' => $user->comments()->with('insight')->get()->map(fn (Comment $c) => [
                'text' => $c->content, 'status' => $c->status->value, 'anonymous' => $c->is_anonymous, 'submitted_at' => $c->submitted_at, 'consented_at' => $c->consented_at,
                'ai' => $c->insight?->only(['sentiment', 'confidence', 'emotion', 'opinion', 'language', 'details']),
            ]),
            'replies' => $user->commentReplies()->get(['content', 'status', 'created_at']),
            'suggestions' => $user->suggestions()->get(['title', 'content', 'status', 'created_at']),
            'answers' => QuestionResponse::query()->where('user_id', $user->id)->with('question:id,question_text')->get()
                ->map(fn ($r) => ['question' => $r->question->question_text, 'answer' => $r->answer]),
            'saved_consultations' => $user->savedConsultations()->pluck('title'),
            'reports' => $user->reports()->get(['reason', 'description', 'status', 'created_at']),
            'exported_at' => now()->toIso8601String(),
        ]);
    }

    /** GET /notifications */
    public function notifications(PageRequest $request): JsonResponse
    {
        $page = $request->user()->notifications()->paginate($request->integer('per_page', 20))->through(fn (Notification $n) => self::notification($n));

        return ApiResponse::page($page, 'notifications', extra: ['unread' => $request->user()->unreadNotifications()->count()]);
    }

    /** POST /notifications/read : one notification, or all of them without an id. */
    public function markRead(Request $request, ?string $id = null): JsonResponse
    {
        $request->user()->unreadNotifications()->when($id, fn ($q) => $q->whereKey($id))->update(['read_at' => now()]);

        return ApiResponse::success(['unread' => $request->user()->unreadNotifications()->count()]);
    }

    /**
     * @return array<string, mixed>
     */
    private static function notification(Notification $n): array
    {
        return [
            'id' => $n->id,
            'type' => $n->data['kind'] ?? 'update',
            'title' => $n->title,
            'detail' => $n->message,
            'url' => $n->data['url'] ?? null,
            'minutesAgo' => (int) $n->created_at->diffInMinutes(now()),
            'createdAt' => $n->created_at->toIso8601String(),
            'unread' => $n->read_at === null,
        ];
    }
}
