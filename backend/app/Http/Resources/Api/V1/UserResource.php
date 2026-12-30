<?php

namespace App\Http\Resources\Api\V1;

use App\Enums\Permission;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Safe public shape of a user. Never add password, remember_token or other
 * internal columns here.
 *
 * @mixin User
 */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'stakeholder_type' => $this->stakeholder_type,
            'district' => $this->district,
            'profile_image' => $this->profile_image,
            'status' => $this->status?->value,
            'role' => $this->role?->name->value,
            'role_label' => $this->role?->name->label(),
            'permissions' => array_map(fn (Permission $permission) => $permission->value, $this->permissions()),
            'email_verified' => $this->hasVerifiedEmail(),
            'email_verified_at' => $this->email_verified_at?->toIso8601String(),
            'last_login_at' => $this->last_login_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
