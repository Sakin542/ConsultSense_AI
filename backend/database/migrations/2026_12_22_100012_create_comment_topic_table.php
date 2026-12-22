<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Pivot: comments <-> topics. Each pair appears once.
     */
    public function up(): void
    {

        Schema::create('comment_topic', function (Blueprint $table) {
            $table->id();
            $table->foreignId('comment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('topic_id')->constrained()->cascadeOnDelete();
            $table->decimal('confidence_score', 5, 4)->nullable();
            $table->string('source', 20)->default('ai');
            $table->timestamps();

            $table->unique(['comment_id', 'topic_id']);
            $table->index('topic_id');
        });

        $this->check('comment_topic', 'comment_topic_score_check', 'confidence_score IS NULL OR (confidence_score >= 0 AND confidence_score <= 1)');
    }

    public function down(): void
    {
        Schema::dropIfExists('comment_topic');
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
