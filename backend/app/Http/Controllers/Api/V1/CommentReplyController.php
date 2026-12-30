<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\CommentStatus;
use App\Enums\Permission;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreReplyRequest;
use App\Http\Resources\Api\V1\ReplyResource;
use App\Models\Comment;
use App\Models\CommentReply;
use App\Services\AuditLogger;
use App\Services\ModerationService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommentReplyController extends Controller
{
    /** POST /comments/{comment}/replies : staff replies are published at once, others wait for a moderator. */
    public function store(StoreReplyRequest $request, Comment $comment, ModerationService $moderation, AuditLogger $audit): JsonResponse
    {
        $user = $request->user();
        abort_unless($comment->status === CommentStatus::Approved || $user->isAdmin(), 404);

        $parent = $request->validated('parent_reply_id');
        abort_if($parent && ! $comment->replies()->whereKey($parent)->exists(), 422, 'That reply belongs to another comment.');

        $official = $user->hasPermission(Permission::ModerateComments);
        $reply = new CommentReply(['content' => trim($request->validated('text'))]);
        $reply->forceFill([
            'comment_id' => $comment->id,
            'user_id' => $user->id,
            'parent_reply_id' => $parent,
            'is_official' => $official,
            'status' => $official ? CommentStatus::Approved : CommentStatus::Pending,
        ])->save();

        if ($official) {
            $moderation->notifyReply($reply);
            $audit->log('comment.official_reply', $comment, $user);
        }

        return ApiResponse::created(['reply' => new ReplyResource($reply->fresh(['user', 'comment']))], $official ? 'Reply published.' : 'Thank you. A moderator will review your reply before it is published.');
    }

    /** DELETE /replies/{reply} */
    public function destroy(Request $request, CommentReply $reply): JsonResponse
    {
        abort_unless($reply->user_id === $request->user()->id, 403);
        $reply->delete();

        return ApiResponse::success(message: 'Reply deleted.');
    }
}
