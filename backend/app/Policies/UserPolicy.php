<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Models\User;

class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission(Permission::ManageUsers);
    }

    /**
     * Admins may change other users' roles but never their own, so an admin
     * cannot lock out the last administrator by accident and nobody can use
     * this endpoint to change their own privileges.
     */
    public function updateRole(User $user, User $target): bool
    {
        return $user->hasPermission(Permission::ManageUsers) && ! $user->is($target);
    }
}
