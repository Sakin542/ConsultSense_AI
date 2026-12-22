<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database. Create an administrator with
     * `php artisan app:create-admin` (no default credentials are seeded).
     */
    public function run(): void
    {
        $this->call(RoleSeeder::class);
    }
}
