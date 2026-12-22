<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Pivot: comments <-> keywords. Each pair appears once.
     */
    public function up(): void
    {

        Schema::create('comment_keyword', function (Blueprint $table) {
            $table->id();
            $table->foreignId('comment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('keyword_id')->constrained()->cascadeOnDelete();
            $table->decimal('relevance_score', 5, 4)->nullable();
            $table->string('source', 20)->default('ai');
            $table->timestamps();

            $table->unique(['comment_id', 'keyword_id']);
            $table->index('keyword_id');
        });

        $this->check('comment_keyword', 'comment_keyword_score_check', 'relevance_score IS NULL OR (relevance_score >= 0 AND relevance_score <= 1)');
    }

    public function down(): void
    {
        Schema::dropIfExists('comment_keyword');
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
