<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Admin\UpdateUserRoleRequest;
use App\Http\Resources\Api\V1\UserResource;
use App\Models\Role;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class UserRoleController extends Controller
{
    /** PATCH /admin/users/{user}/role — guarded by UserPolicy::updateRole. */
    public function update(UpdateUserRoleRequest $request, User $user): JsonResponse
    {
        $user->role()->associate(Role::findByRole(UserRole::from($request->validated('role'))));
        $user->save();

        return ApiResponse::success(['user' => new UserResource($user)], 'User role updated.');
    }
}
