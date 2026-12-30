<?php

use App\Http\Controllers\Api\V1\AccountController;
use App\Http\Controllers\Api\V1\Admin\AnalyticsController;
use App\Http\Controllers\Api\V1\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\V1\Admin\CommentController as AdminCommentController;
use App\Http\Controllers\Api\V1\Admin\ConsultationController as AdminConsultationController;
use App\Http\Controllers\Api\V1\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\InsightController;
use App\Http\Controllers\Api\V1\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\V1\Admin\UserRoleController;
use App\Http\Controllers\Api\V1\AiToolController;
use App\Http\Controllers\Api\V1\Auth\EmailVerificationController;
use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\NewPasswordController;
use App\Http\Controllers\Api\V1\Auth\PasswordResetLinkController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\CommentController;
use App\Http\Controllers\Api\V1\CommentReplyController;
use App\Http\Controllers\Api\V1\ConsultationController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\MyActivityController;
use App\Http\Controllers\Api\V1\ParticipationController;
use App\Http\Controllers\Api\V1\PasswordController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\TransparencyController;
use App\Models\User;
use Illuminate\Routing\Middleware\ValidateSignature;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 — /api/v1
|--------------------------------------------------------------------------
|
| Authentication is Sanctum SPA (cookie + session) for the React app:
|   1. GET /sanctum/csrf-cookie   2. POST /api/v1/login   3. call protected routes
|
| Add one route group per module as it is built. Controllers go in
| App\Http\Controllers\Api\V1, Form Requests in App\Http\Requests\Api\V1
| (extending ApiFormRequest), API Resources in App\Http\Resources\Api\V1.
|
*/

Route::get('health', HealthController::class)->name('health');

// --- Public authentication ----------------------------------------------
Route::middleware('frontend')->group(function () {
    Route::post('register', RegisterController::class)->middleware('throttle:register')->name('register');
    Route::post('login', LoginController::class)->middleware('throttle:login')->name('login');
});

Route::middleware('throttle:password-reset')->group(function () {
    Route::post('forgot-password', PasswordResetLinkController::class)->name('password.email');
    Route::post('reset-password', NewPasswordController::class)->name('password.store');
});

Route::get('email/verify/{id}/{hash}', [EmailVerificationController::class, 'verify'])
    ->middleware([ValidateSignature::relative(), 'throttle:verification'])
    ->whereNumber('id')
    ->name('verification.verify');

// --- Public consultations ------------------------------------------------
Route::get('categories', [CategoryController::class, 'index'])->name('categories.index');
Route::get('consultations', [ConsultationController::class, 'index'])->name('consultations.index');
Route::get('consultations/{consultation}', [ConsultationController::class, 'show'])->whereNumber('consultation')->name('consultations.show');
Route::get('consultations/{consultation}/plain-summary', [ConsultationController::class, 'plainSummary'])
    ->whereNumber('consultation')->middleware('throttle:ai')->name('consultations.plain-summary');
Route::get('documents/{document}', [ConsultationController::class, 'document'])->name('documents.show');
Route::get('comments', [CommentController::class, 'index'])->name('comments.index');
Route::get('transparency', [TransparencyController::class, 'index'])->name('transparency');
Route::get('live', [TransparencyController::class, 'live'])->name('live');
Route::post('ai/sentiment', [AiToolController::class, 'sentiment'])->middleware('throttle:ai')->name('ai.sentiment');

// --- Authenticated (any role, verified or not) ---------------------------
Route::middleware('auth:sanctum')->group(function () {
    Route::post('logout', LogoutController::class)->middleware('frontend')->name('logout');

    Route::get('me', [ProfileController::class, 'show'])->name('me');
    Route::put('profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::put('change-password', [PasswordController::class, 'update'])->name('password.change');
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::get('email/verification-status', [EmailVerificationController::class, 'status'])->name('verification.status');
    Route::post('email/verification-notification', [EmailVerificationController::class, 'send'])
        ->middleware('throttle:verification')
        ->name('verification.send');

    Route::delete('account', [AccountController::class, 'destroy'])->middleware(['frontend', 'throttle:login'])->name('account.destroy');

    // --- Personal area ---------------------------------------------------
    Route::get('dashboard/citizen', [MyActivityController::class, 'dashboard'])->name('dashboard.citizen');
    Route::get('my/comments', [MyActivityController::class, 'comments'])->middleware('can:view-own-history')->name('my.comments');
    Route::get('my/contributions', [MyActivityController::class, 'contributions'])->middleware('can:view-own-history')->name('my.contributions');
    Route::get('my/data', [MyActivityController::class, 'export'])->middleware('can:view-own-history')->name('my.data');
    Route::middleware('can:view-own-notifications')->group(function () {
        Route::get('notifications', [MyActivityController::class, 'notifications'])->name('notifications.index');
        Route::post('notifications/read/{id?}', [MyActivityController::class, 'markRead'])->whereUuid('id')->name('notifications.read');
    });

    // --- Participation: verified accounts --------------------------------
    Route::middleware('verified')->group(function () {
        Route::post('consultations/{consultation}/save', [ParticipationController::class, 'save'])->whereNumber('consultation')->name('consultations.save');
        Route::delete('consultations/{consultation}/save', [ParticipationController::class, 'unsave'])->whereNumber('consultation')->name('consultations.unsave');

        Route::middleware(['can:submit-comments', 'throttle:participate'])->group(function () {
            Route::post('comments', [CommentController::class, 'store'])->name('comments.store');
            Route::put('comments/{comment}', [CommentController::class, 'update'])->name('comments.update');
            Route::delete('comments/{comment}', [CommentController::class, 'destroy'])->name('comments.destroy');
            Route::post('comments/{comment}/report', [CommentController::class, 'report'])->name('comments.report');
            Route::post('comments/{comment}/replies', [CommentReplyController::class, 'store'])->name('replies.store');
            Route::delete('replies/{reply}', [CommentReplyController::class, 'destroy'])->name('replies.destroy');
            Route::post('consultations/{consultation}/responses', [ParticipationController::class, 'respond'])->whereNumber('consultation')->name('consultations.respond');
            Route::post('consultations/{consultation}/suggestions', [ParticipationController::class, 'suggest'])
                ->whereNumber('consultation')->middleware('can:submit-suggestions')->name('consultations.suggest');
        });

        Route::middleware('throttle:ai')->group(function () {
            Route::post('consultations/{consultation}/ask', [AiToolController::class, 'ask'])->whereNumber('consultation')->name('consultations.ask');
            Route::post('comments/{comment}/translate', [AiToolController::class, 'translate'])->name('comments.translate');
        });
    });

    // --- Administration: verified admins only ---------------------------
    Route::prefix('admin')->name('admin.')->middleware(['verified', 'role:admin'])->group(function () {
        Route::get('dashboard', AdminDashboardController::class)
            ->middleware('can:access-admin-dashboard')
            ->name('dashboard');
        Route::get('users', [AdminUserController::class, 'index'])
            ->middleware('can:viewAny,'.User::class)
            ->name('users.index');
        Route::patch('users/{user}/role', [UserRoleController::class, 'update'])
            ->middleware('can:updateRole,user')
            ->name('users.role.update');

        Route::middleware('can:manage-consultations')->group(function () {
            Route::apiResource('consultations', AdminConsultationController::class);
            Route::post('consultations/{consultation}/status', [AdminConsultationController::class, 'status'])->name('consultations.status');
            Route::put('consultations/{consultation}/outcome', [AdminConsultationController::class, 'outcome'])->name('consultations.outcome');
            Route::post('consultations/{consultation}/documents', [AdminConsultationController::class, 'addDocument'])->name('documents.store');
            Route::delete('documents/{document}', [AdminConsultationController::class, 'removeDocument'])->name('documents.destroy');
        });
        Route::apiResource('categories', AdminCategoryController::class)->only(['store', 'update'])->middleware('can:manage-categories');

        Route::middleware('can:moderate-comments')->group(function () {
            Route::get('comments', [AdminCommentController::class, 'index'])->name('comments.index');
            Route::post('comments/{comment}/moderate', [AdminCommentController::class, 'moderate'])->name('comments.moderate');
            Route::post('comments/{comment}/draft-reply', [AdminCommentController::class, 'draftReply'])->middleware('throttle:ai')->name('comments.draft-reply');
            Route::get('replies', [AdminCommentController::class, 'replies'])->name('replies.index');
            Route::post('replies/{reply}/moderate', [AdminCommentController::class, 'moderateReply'])->name('replies.moderate');
            Route::patch('reports/{report}', [AdminCommentController::class, 'resolveReport'])->name('reports.update');
            Route::get('questions', [InsightController::class, 'questions'])->name('questions.index');
            Route::post('questions/{question}/answer', [InsightController::class, 'answer'])->name('questions.answer');
            Route::get('suggestions', [InsightController::class, 'suggestions'])->name('suggestions.index');
            Route::patch('suggestions/{suggestion}', [InsightController::class, 'reviewSuggestion'])->name('suggestions.update');
        });

        Route::middleware('can:view-ai-analysis')->group(function () {
            Route::post('comments/{comment}/ai-review', [AdminCommentController::class, 'review'])->name('comments.ai-review');
            Route::post('comments/{comment}/reanalyze', [AdminCommentController::class, 'reanalyze'])->name('comments.reanalyze');
            Route::get('consultations/{consultation}/insights', [InsightController::class, 'show'])->name('insights.show');
            Route::get('alerts', [InsightController::class, 'alerts'])->name('alerts.index');
            Route::post('alerts/{alert}/acknowledge', [InsightController::class, 'acknowledge'])->name('alerts.acknowledge');
            Route::get('topics', [AnalyticsController::class, 'topics'])->name('topics.index');
            Route::get('models', [InsightController::class, 'models'])->name('models.index');
            Route::post('models/retrain', [InsightController::class, 'retrain'])->middleware('can:manage-settings')->name('models.retrain');
        });

        Route::middleware('can:generate-reports')->group(function () {
            Route::get('comments/export', [AdminCommentController::class, 'export'])->name('comments.export');
            Route::get('consultations/{consultation}/ai-reports', [InsightController::class, 'reports'])->name('ai-reports.index');
            Route::post('consultations/{consultation}/ai-reports', [InsightController::class, 'generate'])->name('ai-reports.store');
            Route::post('ai-reports/{report}/review', [InsightController::class, 'reviewReport'])->name('ai-reports.review');
        });

        Route::middleware('can:view-analytics')->group(function () {
            Route::get('analytics', [AnalyticsController::class, 'index'])->name('analytics.index');
            Route::get('analytics/details', [AnalyticsController::class, 'details'])->name('analytics.details');
            Route::get('analytics/compare', [AnalyticsController::class, 'compare'])->name('analytics.compare');
        });

        Route::middleware('can:manage-settings')->group(function () {
            Route::get('audit-logs', [AnalyticsController::class, 'auditLogs'])->name('audit-logs.index');
            Route::get('system', [AnalyticsController::class, 'system'])->name('system');
        });
    });
});
