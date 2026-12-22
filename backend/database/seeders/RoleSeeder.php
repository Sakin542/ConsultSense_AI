<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Role;
use Illuminate\Database\Seeder;

/**
 * Keeps the roles table in sync with App\Enums\UserRole. Safe to run repeatedly.
 */
class RoleSeeder extends Seeder
{
    public function run(): void
    {
        foreach (UserRole::cases() as $role) {
            Role::query()->updateOrCreate(['name' => $role], ['label' => $role->label()]);
        }
    }
}
