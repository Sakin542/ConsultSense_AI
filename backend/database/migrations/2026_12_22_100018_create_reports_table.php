<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * User-submitted content reports (not analytics reports, which come later).
     */
    public function up(): void
    {

        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('consultation_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignId('comment_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignId('comment_reply_id')->nullable()->constrained()->restrictOnDelete();
            $table->string('reason', 30);
            $table->text('description')->nullable();
            $table->string('status', 20)->default('pending');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->text('resolution_note')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
        });

        // Exactly one target: a consultation, a comment OR a reply.
        $this->check('reports', 'reports_single_target_check', '(consultation_id IS NOT NULL) + (comment_id IS NOT NULL) + (comment_reply_id IS NOT NULL) = 1');
    }

    public function down(): void
    {
        Schema::dropIfExists('reports');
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
