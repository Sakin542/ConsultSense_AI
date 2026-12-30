<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Admin\SaveCategoryRequest;
use App\Models\ConsultationCategory;
use App\Services\AuditLogger;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    /** POST /admin/categories */
    public function store(SaveCategoryRequest $request, AuditLogger $audit): JsonResponse
    {
        $name = $request->validated('name');
        $category = ConsultationCategory::query()->create(['status' => 'active', ...$request->validated(), 'slug' => Str::slug($name) ?: Str::lower(Str::random(10))]);
        $audit->log('category.created', $category, newValues: $request->validated());

        return ApiResponse::created(['id' => $category->id], 'Category created.');
    }

    /** PUT /admin/categories/{category} : switch off instead of deleting, so old consultations keep theirs. */
    public function update(SaveCategoryRequest $request, ConsultationCategory $category, AuditLogger $audit): JsonResponse
    {
        $category->update($request->validated());
        $audit->log('category.updated', $category, newValues: $request->validated());

        return ApiResponse::success(message: 'Category updated.');
    }
}
