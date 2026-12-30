<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\ConsultationCategory;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class CategoryController extends Controller
{
    /** GET /categories */
    public function index(): JsonResponse
    {
        return ApiResponse::success([
            'categories' => ConsultationCategory::query()->where('status', 'active')->orderBy('name')->get(['id', 'name', 'description']),
        ]);
    }
}
