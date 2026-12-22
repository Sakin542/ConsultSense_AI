<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * source separates citizen-submitted, AI-detected and admin suggestions, so AI\noutput is never presented as something a citizen said.
     */
    public function up(): void
    {

        Schema::create('suggestions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->constrained()->restrictOnDelete();
            $table->foreignId('comment_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title')->nullable();
            $table->text('content');
            $table->string('source', 20)->default('citizen');
            $table->string('status', 20)->default('pending');
            $table->decimal('confidence_score', 5, 4)->nullable();
            $table->timestamps();

            $table->index(['consultation_id', 'status']);
            $table->index(['source', 'status']);
        });

        $this->check('suggestions', 'suggestions_confidence_check', 'confidence_score IS NULL OR (confidence_score >= 0 AND confidence_score <= 1)');
    }

    public function down(): void
    {
        Schema::dropIfExists('suggestions');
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
