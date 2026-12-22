<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Append-only moderation history. Target foreign keys RESTRICT deletion, so\nmoderated content cannot be hard-deleted and history cannot be orphaned.
     */
    public function up(): void
    {

        Schema::create('moderations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('comment_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignId('comment_reply_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignId('moderator_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 20);
            $table->text('reason')->nullable();
            $table->string('moderation_source', 20)->default('human');
            $table->string('status', 20)->default('pending_review');
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'moderation_source']);
        });

        // Exactly one target: a comment OR a reply.
        $this->check('moderations', 'moderations_single_target_check', '(comment_id IS NOT NULL) + (comment_reply_id IS NOT NULL) = 1');
    }

    public function down(): void
    {
        Schema::dropIfExists('moderations');
    }

    /**
     * CHECK constraints are enforced by MySQL 8.0.16+ / MariaDB 10.2+.
     */
    private function check(string $table, string $name, string $expression): void
    {
        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) {
            DB::statement("ALTER TABLE `{$table}` ADD CONSTRAINT `{$name}` CHECK ({$expression})");
        }
    }
};
