<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * One sentiment classification per analysis run; earlier runs are kept.
     */
    public function up(): void
    {

        Schema::create('sentiment_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('comment_id')->constrained()->restrictOnDelete();
            $table->foreignId('ai_analysis_id')->nullable()->constrained('ai_analyses')->nullOnDelete();
            $table->string('sentiment_label', 20);
            $table->decimal('confidence_score', 5, 4);
            $table->string('model_name', 100)->nullable();
            $table->timestamp('analyzed_at');
            $table->timestamps();

            $table->index(['comment_id', 'analyzed_at']);
            $table->index('sentiment_label');
        });

        $this->check('sentiment_results', 'sentiment_results_confidence_check', 'confidence_score >= 0 AND confidence_score <= 1');
    }

    public function down(): void
    {
        Schema::dropIfExists('sentiment_results');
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
