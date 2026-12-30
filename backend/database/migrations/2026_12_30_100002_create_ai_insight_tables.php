<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // The current AI reading of a comment (one row each). History stays in ai_analyses.
        Schema::create('comment_insights', function (Blueprint $table) {
            $table->id();
            $table->foreignId('comment_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('ai_analysis_id')->nullable()->constrained('ai_analyses')->nullOnDelete();
            $table->string('language', 10);
            $table->string('sentiment', 20);
            $table->decimal('sentiment_score', 5, 4);
            $table->decimal('confidence', 5, 4);
            $table->string('emotion', 20)->nullable();
            $table->string('opinion', 20);
            $table->string('priority', 20);
            $table->unsignedTinyInteger('priority_score');
            $table->boolean('is_flagged')->default(false);
            $table->boolean('needs_review')->default(false);
            // Aspects, entities, concerns, explanation, summary and moderation flags.
            $table->json('details');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['needs_review', 'priority_score']);
            $table->index('sentiment');
        });

        // What a reviewer decided about a prediction. Also the training data for the next model.
        Schema::create('ai_feedback', function (Blueprint $table) {
            $table->id();
            $table->foreignId('comment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('predicted_sentiment', 20);
            $table->string('sentiment', 20);
            $table->string('emotion', 20)->nullable();
            $table->string('opinion', 20);
            $table->text('note')->nullable();
            $table->string('model_version', 50)->nullable();
            $table->timestamps();
        });

        Schema::create('citizen_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('comment_id')->nullable()->constrained()->nullOnDelete();
            $table->text('content');
            $table->string('status', 20)->default('open');
            $table->text('answer')->nullable();
            $table->foreignId('answered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('answered_at')->nullable();
            $table->timestamps();
            $table->index(['consultation_id', 'status']);
        });

        Schema::create('ai_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->constrained()->cascadeOnDelete();
            $table->uuid('run_id')->nullable();
            $table->string('status', 20)->default('generating');
            $table->string('generated_by', 20)->nullable();
            $table->unsignedInteger('comment_count')->default(0);
            $table->json('content')->nullable();
            $table->json('insights')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['consultation_id', 'status']);
        });

        Schema::create('ai_alerts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('comment_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('type', 40);
            $table->string('severity', 20);
            $table->string('title');
            $table->text('detail');
            // Stops the same event from raising a second alert.
            $table->string('fingerprint', 120)->unique();
            $table->foreignId('acknowledged_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('acknowledged_at')->nullable();
            $table->timestamps();
            $table->index(['acknowledged_at', 'created_at']);
        });

        Schema::create('consultation_outcomes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->unique()->constrained()->cascadeOnDelete();
            $table->text('summary');
            $table->json('policy_changes');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['consultation_outcomes', 'ai_alerts', 'ai_reports', 'citizen_questions', 'ai_feedback', 'comment_insights'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
