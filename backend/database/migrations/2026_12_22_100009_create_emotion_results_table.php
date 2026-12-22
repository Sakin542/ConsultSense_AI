<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Several emotions per comment, each with its own confidence.
     */
    public function up(): void
    {

        Schema::create('emotion_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('comment_id')->constrained()->restrictOnDelete();
            $table->foreignId('ai_analysis_id')->nullable()->constrained('ai_analyses')->nullOnDelete();
            $table->string('emotion_label', 20);
            $table->decimal('confidence_score', 5, 4);
            $table->string('model_name', 100)->nullable();
            $table->timestamp('analyzed_at');
            $table->timestamps();

            $table->index(['comment_id', 'analyzed_at']);
            $table->unique(['ai_analysis_id', 'emotion_label']);
            $table->index('emotion_label');
        });

        $this->check('emotion_results', 'emotion_results_confidence_check', 'confidence_score >= 0 AND confidence_score <= 1');
    }

    public function down(): void
    {
        Schema::dropIfExists('emotion_results');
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
