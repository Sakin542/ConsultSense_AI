<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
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
        ], 'Admin dashboard retrieved.');
    }
}
