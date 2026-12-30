<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DeleteAccountRequest;
use App\Services\AuditLogger;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AccountController extends Controller
{
    /**
     * DELETE /account : removes the person, keeps the public record.
     *
     * Published comments stay, without a name, because decisions were based on
     * them. Everything else that identifies the person is erased.
     */
    public function destroy(DeleteAccountRequest $request, AuditLogger $audit): JsonResponse
    {
        $user = $request->user();
        abort_if($user->isAdmin(), 403, 'Ask another administrator to change your role first.');

        DB::transaction(function () use ($user, $audit): void {
            $user->comments()->update(['is_anonymous' => true]);
            $user->comments()->where('status', 'pending')->delete();
            $user->commentReplies()->where('status', 'pending')->delete();
            $user->savedConsultations()->detach();
            $user->notifications()->delete();
            $user->tokens()->delete();
            $user->auditLogs()->update(['ip_address' => null, 'user_agent' => null]);
            $user->forceFill([
                'name' => 'Deleted user',
                'email' => 'deleted-'.$user->id.'-'.Str::lower(Str::random(8)).'@invalid.example',
                'phone' => null, 'profile_image' => null, 'stakeholder_type' => null, 'district' => null,
                'password' => Str::random(64), 'remember_token' => null, 'email_verified_at' => null,
                'status' => UserStatus::Deactivated,
            ])->save();
            $audit->log('account.deleted', $user, $user);
        });

        auth('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return ApiResponse::success(message: 'Your account was deleted.');
    }
}
