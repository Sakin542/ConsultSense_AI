<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Adds the role relationship and profile fields to the existing users
     * table without losing data: existing users are backfilled with the
     * "user" role before the column becomes required.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('phone', 20)->nullable()->after('email');
            $table->unsignedBigInteger('role_id')->nullable()->after('phone');
            $table->timestamp('last_login_at')->nullable()->after('remember_token');
        });

        DB::table('users')
            ->whereNull('role_id')
            ->update(['role_id' => DB::table('roles')->where('name', 'user')->value('id')]);

        Schema::table('users', function (Blueprint $table) {
            $table->unsignedBigInteger('role_id')->nullable(false)->change();
            $table->foreign('role_id')->references('id')->on('roles')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['role_id']);
            $table->dropColumn(['phone', 'role_id', 'last_login_at']);
        });
    }
};
