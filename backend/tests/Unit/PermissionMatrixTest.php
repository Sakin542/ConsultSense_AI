<?php

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\Gate;

/** In-memory user with the given role; no database needed. */
function userWithRole(UserRole $role): User
{
    return (new User)->setRelation('role', new Role(['name' => $role]));
}

/** The intended matrix, written out so a change to UserRole must be deliberate. */
const CITIZEN_PERMISSIONS = [
    'access-citizen-dashboard',
    'view-consultations',
    'participate-in-consultations',
    'submit-comments',
    'submit-suggestions',
    'view-own-history',
    'manage-own-profile',
    'view-own-notifications',
];

it('grants every permission to admins', function (Permission $permission) {
    expect(Gate::forUser(userWithRole(UserRole::Admin))->allows($permission->value))->toBeTrue();
})->with(Permission::cases());

it('grants citizens only participation permissions', function (Permission $permission) {
    expect(Gate::forUser(userWithRole(UserRole::User))->allows($permission->value))
        ->toBe(in_array($permission->value, CITIZEN_PERMISSIONS, true));
})->with(Permission::cases());

it('denies everything to a user without a role', function () {
    $user = (new User)->setRelation('role', null);

    expect(Gate::forUser($user)->allows(Permission::ViewConsultations->value))->toBeFalse()
        ->and(Gate::forUser($user)->allows(Permission::ManageUsers->value))->toBeFalse();
});
