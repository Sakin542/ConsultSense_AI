<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Extends the STEP 04 users table. Existing users become "active".
     */
    public function up(): void
    {

        Schema::table('users', function (Blueprint $table) {
            $table->string('profile_image')->nullable()->after('phone');
            $table->string('status', 20)->default('active')->after('role_id');
            $table->index('status');
        });
    }

    public function down(): void
    {

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['status']);
            $table->dropColumn(['profile_image', 'status']);
        });
    }
};
