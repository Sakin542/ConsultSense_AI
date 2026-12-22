<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * One row per AI processing job (queued in Redis, run by the FastAPI service).\nResults live in sentiment_results / emotion_results; old jobs are kept as history.
     */
    public function up(): void
    {

        Schema::create('ai_analyses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('comment_id')->constrained()->restrictOnDelete();
            $table->string('analysis_type', 30);
            $table->string('status', 20)->default('pending');
            $table->string('model_name', 100)->nullable();
            $table->string('model_version', 50)->nullable();
            $table->string('language', 10)->nullable();
            // SHA-256 of the analysed text + type + model, for duplicate request detection.
            $table->char('input_hash', 64)->nullable();
            $table->json('request_metadata')->nullable();
            $table->json('result_metadata')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->unsignedInteger('processing_time_ms')->nullable();
            $table->timestamps();

            $table->index(['comment_id', 'analysis_type', 'status']);
            $table->index(['status', 'created_at']);
            $table->index('input_hash');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_analyses');
    }
};
