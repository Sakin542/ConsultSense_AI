<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Minimal roles table for STEP 04. STEP 05 may add columns (e.g. a
     * permissions pivot) but must keep `name` as the stable role slug.
     */
    public function up(): void
    {
        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name', 50)->unique();
            $table->string('label', 100);
            $table->string('description')->nullable();
            $table->timestamps();
        });

        // Reference data the application cannot run without, so it ships with
        // the schema instead of an optional seeder. Values are fixed here on
        // purpose: later changes to App\Enums\UserRole must not alter history.
        $now = now();

        DB::table('roles')->insert([
            ['name' => 'admin', 'label' => 'Administrator', 'description' => 'Manages consultations, users, moderation, AI insights and reports.', 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'user', 'label' => 'Citizen', 'description' => 'Takes part in consultations, comments, replies and suggestions.', 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('roles');
    }
};
