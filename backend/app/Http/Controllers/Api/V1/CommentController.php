<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\CommentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ListCommentsRequest;
use App\Http\Requests\Api\V1\StoreCommentRequest;
use App\Http\Requests\Api\V1\StoreReportRequest;
use App\Http\Requests\Api\V1\UpdateCommentRequest;
use App\Http\Resources\Api\V1\CommentResource;
use App\Jobs\AnalyzeComment;
use App\Models\Comment;
use App\Models\Consultation;
use App\Models\Report;
use App\Services\AuditLogger;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class CommentController extends Controller
{
    /** GET /comments?consultation_id=&sentiment=&search=&page= : published comments, plus the reader's own that wait for approval. */
    public function index(ListCommentsRequest $request): JsonResponse
    {
        $user = $request->user('sanctum');
        $f = $request->validated();
        Consultation::query()->visibleTo($user)->findOrFail($f['consultation_id']);

        $page = Comment::query()->filter(collect($f)->only(['consultation_id', 'sentiment', 'search'])->all())
            ->where(fn (Builder $q) => $q->approved()->when($user, fn (Builder $w) => $w->orWhere(
                fn (Builder $own) => $own->where('user_id', $user->id)->where('status', CommentStatus::Pending)
            )))
            ->with(['user', 'insight', 'replies' => fn ($q) => $q->approved()->with('user')->oldest('id')])
            ->latest('submitted_at')->latest('id')
            ->paginate($request->integer('per_page', 20));

        return ApiResponse::page($page, 'comments', CommentResource::class, 'Comments retrieved.');
    }

    /** POST /comments */
    public function store(StoreCommentRequest $request): JsonResponse
    {
        $consultation = Consultation::query()->visibleTo($request->user())->findOrFail($request->integer('consultation_id'));
        $this->ensureOpen($consultation);

        $comment = new Comment(['content' => trim($request->validated('text')), 'is_anonymous' => $request->boolean('anonymous')]);
        $comment->forceFill(['consultation_id' => $consultation->id, 'user_id' => $request->user()->id, 'submitted_at' => now(), 'consented_at' => now()])->save();
        AnalyzeComment::dispatch($comment);

        return ApiResponse::created(['comment' => $this->resource($comment)], 'Thank you. A moderator will review your comment before it is published.');
    }

    /** PUT /comments/{comment} : an edited comment goes back to moderation. */
    public function update(UpdateCommentRequest $request, Comment $comment): JsonResponse
    {
        $this->ensureOwn($request, $comment);
        $this->ensureOpen($comment->consultation()->firstOrFail());
        abort_unless(in_array($comment->status, [CommentStatus::Pending, CommentStatus::Approved], true), 409, 'A moderator already decided on this comment.');

        $comment->fill(['content' => trim($request->validated('text')), 'is_anonymous' => $request->boolean('anonymous', $comment->is_anonymous)]);

        if ($comment->isDirty('content')) {
            $comment->status = CommentStatus::Pending;
            $comment->save();
            // The old labels describe words that are gone.
            $comment->insight()->delete();
            AnalyzeComment::dispatch($comment);
        } else {
            $comment->save();
        }

        return ApiResponse::success(['comment' => $this->resource($comment)], 'Comment updated.');
    }

    /** DELETE /comments/{comment} */
    public function destroy(Request $request, Comment $comment): JsonResponse
    {
        $this->ensureOwn($request, $comment);
        $comment->delete();

        return ApiResponse::success(message: 'Comment deleted.');
    }

    /** POST /comments/{comment}/report */
    public function report(StoreReportRequest $request, Comment $comment, AuditLogger $audit): JsonResponse
    {
        abort_unless($comment->status === CommentStatus::Approved, 404);
        abort_if($comment->reports()->open()->where('user_id', $request->user()->id)->exists(), 409, 'You already reported this comment.');

        $report = new Report([...$request->validated(), 'comment_id' => $comment->id]);
        $report->forceFill(['user_id' => $request->user()->id])->save();
        $audit->log('comment.reported', $comment, $request->user(), $report->reason->value);

        return ApiResponse::created(message: 'Thank you. A moderator will look at this comment.');
    }

    private function resource(Comment $comment): CommentResource
    {
        return new CommentResource($comment->fresh(['user', 'insight']));
    }

    private function ensureOwn(Request $request, Comment $comment): void
    {
        abort_unless($comment->user_id === $request->user()->id, 403);
    }

    private function ensureOpen(Consultation $consultation): void
    {
        if (! $consultation->acceptsComments()) {
            throw ValidationException::withMessages(['consultation_id' => ['This consultation is not open for comments.']]);
        }
    }
}
