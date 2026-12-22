<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Admin\ListUsersRequest;
use App\Http\Resources\Api\V1\UserResource;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

class UserController extends Controller
{
    /** GET /admin/users?search=&role=&verified=&page=&per_page= */
    public function index(ListUsersRequest $request): JsonResponse
    {
        $search = $request->validated('search');
        $role = $request->validated('role');

        $users = User::query()
            ->when($search, fn (Builder $query) => $query->where(
                fn (Builder $q) => $q->where('name', 'like', '%'.$search.'%')->orWhere('email', 'like', '%'.$search.'%')
            ))
            ->when($role, fn (Builder $query) => $query->whereRelation('role', 'name', $role))
            ->when($request->has('verified'), fn (Builder $query) => $request->boolean('verified')
                ? $query->whereNotNull('email_verified_at')
                : $query->whereNull('email_verified_at'))
            ->latest('id')
            ->paginate($request->integer('per_page', 15));

        return ApiResponse::success([
            'users' => UserResource::collection($users->getCollection()),
            'meta' => [
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
                'total' => $users->total(),
            ],
        ], 'Users retrieved.');
    }
}
