<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Reference data always; fake demo content everywhere except production.
     * Every seeder is safe to run repeatedly. Create a real administrator
     * with `php artisan app:create-admin` (no credentials are seeded).
     */
    public function run(): void
    {
        $this->call([
            RoleSeeder::class,
            ConsultationCategorySeeder::class,
        ]);

        if (! app()->isProduction()) {
            $this->call(DemoDataSeeder::class);
        }
    }
}
