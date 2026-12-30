<?php

namespace App\Models;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Only profile fields are mass assignable. role_id, status,
     * email_verified_at and last_login_at are always set explicitly.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'phone',
        'stakeholder_type',
        'district',
        'profile_image',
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
        'stakeholder_type' => null,
        'district' => null,
        'profile_image' => null,
        'status' => 'active',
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
            'status' => UserStatus::class,
        ];
    }

    /**
     * @return BelongsTo<Role, $this>
     */
    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    /**
     * Consultations this user created (staff).
     *
     * @return HasMany<Consultation, $this>
     */
    public function consultations(): HasMany
    {
        return $this->hasMany(Consultation::class, 'created_by');
    }

    /**
     * @return HasMany<Comment, $this>
     */
    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    /**
     * @return HasMany<CommentReply, $this>
     */
    public function commentReplies(): HasMany
    {
        return $this->hasMany(CommentReply::class);
    }

    /**
     * @return HasMany<Suggestion, $this>
     */
    public function suggestions(): HasMany
    {
        return $this->hasMany(Suggestion::class);
    }

    /**
     * Moderation decisions made by this user.
     *
     * @return HasMany<Moderation, $this>
     */
    public function moderations(): HasMany
    {
        return $this->hasMany(Moderation::class, 'moderator_id');
    }

    /**
     * Content reports submitted by this user.
     *
     * @return HasMany<Report, $this>
     */
    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }

    /**
     * Content reports this user reviewed (staff).
     *
     * @return HasMany<Report, $this>
     */
    public function reviewedReports(): HasMany
    {
        return $this->hasMany(Report::class, 'reviewed_by');
    }

    /**
     * @return HasMany<AuditLog, $this>
     */
    public function auditLogs(): HasMany
    {
        return $this->hasMany(AuditLog::class);
    }

    /**
     * Database notifications, using App\Models\Notification (overrides the
     * Notifiable trait so $user->notify() stores our model).
     *
     * @return MorphMany<Notification, $this>
     */
    public function notifications(): MorphMany
    {
        return $this->morphMany(Notification::class, 'notifiable')->latest();
    }

    public function isActive(): bool
    {
        return $this->status === UserStatus::Active;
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

    /**
     * @return BelongsToMany<Consultation, $this>
     */
    public function savedConsultations(): BelongsToMany
    {
        return $this->belongsToMany(Consultation::class, 'saved_consultations')->withTimestamps();
    }

    /**
     * @param  Builder<self>  $query
     */
    public function scopeAdmins(Builder $query): void
    {
        $query->where('status', UserStatus::Active)->whereRelation('role', 'name', UserRole::Admin);
    }
}
