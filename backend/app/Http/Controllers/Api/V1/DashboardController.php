<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\UserResource;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * GET /dashboard — tells the frontend which dashboard to show. Activity
     * statistics are added when consultations and comments exist (STEP 05+).
     */
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        return ApiResponse::success([
            'dashboard' => $user->isAdmin() ? 'admin' : 'citizen',
            'user' => new UserResource($user),
        ], 'Dashboard retrieved.');
    }
}
