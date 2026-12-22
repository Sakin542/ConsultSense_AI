<?php

namespace App\Models;

use App\Enums\Permission;
use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Only profile fields are mass assignable. role_id, email_verified_at and
     * last_login_at are always set explicitly, never from request input.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'phone',
        'password',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Defaults for new instances, so freshly created users expose the same
     * attributes as users loaded from the database.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'phone' => null,
        'email_verified_at' => null,
        'last_login_at' => null,
    ];

    /**
     * The role is needed for every authorization check, so it is always loaded.
     *
     * @var list<string>
     */
    protected $with = ['role'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /**
     * @return BelongsTo<Role, $this>
     */
    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    public function hasRole(UserRole $role): bool
    {
        return $this->role?->name === $role;
    }

    public function isAdmin(): bool
    {
        return $this->hasRole(UserRole::Admin);
    }

    public function hasPermission(Permission $permission): bool
    {
        return (bool) $this->role?->name->can($permission);
    }

    /**
     * @return list<Permission>
     */
    public function permissions(): array
    {
        return $this->role?->name->permissions() ?? [];
    }
}
