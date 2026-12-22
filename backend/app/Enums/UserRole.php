<?php

namespace App\Enums;

/**
 * Role slugs stored in roles.name, with the permissions each role grants.
 * Permissions live in code so they are versioned, reviewed and testable.
 */
enum UserRole: string
{
    case Admin = 'admin';
    case User = 'user';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Administrator',
            self::User => 'Citizen',
        };
    }

    /**
     * @return list<Permission>
     */
    public function permissions(): array
    {
        return match ($this) {
            self::Admin => Permission::cases(),
            self::User => [
                Permission::AccessCitizenDashboard,
                Permission::ViewConsultations,
                Permission::ParticipateInConsultations,
                Permission::SubmitComments,
                Permission::SubmitSuggestions,
                Permission::ViewOwnHistory,
                Permission::ManageOwnProfile,
                Permission::ViewOwnNotifications,
            ],
        };
    }

    public function can(Permission $permission): bool
    {
        return in_array($permission, $this->permissions(), true);
    }
}
