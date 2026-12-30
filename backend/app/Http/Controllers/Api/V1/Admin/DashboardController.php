<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\AiAlert;
use App\Models\CitizenQuestion;
use App\Models\Comment;
use App\Models\CommentInsight;
use App\Models\CommentReply;
use App\Models\Report;
use App\Models\Role;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    /** GET /admin/dashboard — account statistics (more modules join later). */
    public function __invoke(): JsonResponse
    {
        $byRole = Role::query()->withCount('users')->get()
            ->mapWithKeys(fn (Role $role) => [$role->name->value => $role->users_count]);

        return ApiResponse::success([
            'users' => [
                'total' => User::query()->count(),
                'verified' => User::query()->whereNotNull('email_verified_at')->count(),
                'unverified' => User::query()->whereNull('email_verified_at')->count(),
                'new_last_7_days' => User::query()->where('created_at', '>=', now()->subDays(7))->count(),
                'by_role' => collect(UserRole::cases())
                    ->mapWithKeys(fn (UserRole $role) => [$role->value => $byRole[$role->value] ?? 0]),
            ],
            'work' => [
                'pending_comments' => Comment::query()->pending()->count(),
                'pending_replies' => CommentReply::query()->where('status', 'pending')->count(),
                'open_reports' => Report::query()->open()->count(),
                'ai_reviews' => CommentInsight::query()->where('needs_review', true)->whereNull('reviewed_at')->whereHas('comment')->count(),
                'open_questions' => CitizenQuestion::query()->where('status', 'open')->count(),
                'open_alerts' => AiAlert::query()->whereNull('acknowledged_at')->count(),
            ],
        ], 'Admin dashboard retrieved.');
    }
}
