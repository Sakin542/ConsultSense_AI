<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Policy details, documents, saved consultations, answers to questions and official replies.
     */
    public function up(): void
    {
        Schema::table('consultations', function (Blueprint $table) {
            $table->string('organization', 150)->nullable()->after('objectives');
            $table->text('summary')->nullable()->after('organization');
            $table->mediumText('policy_text')->nullable()->after('summary');
            $table->string('image', 500)->nullable()->after('policy_text');
        });

        Schema::table('users', function (Blueprint $table) {
            // Optional and self-declared. Used only in grouped analytics.
            $table->string('stakeholder_type', 30)->nullable()->after('phone')->index();
            $table->string('district', 60)->nullable()->after('stakeholder_type')->index();
        });

        Schema::table('comment_replies', function (Blueprint $table) {
            $table->boolean('is_official')->default(false)->after('status');
        });

        Schema::table('comments', function (Blueprint $table) {
            // When the author agreed to publication and AI analysis.
            $table->timestamp('consented_at')->nullable()->after('submitted_at');
        });

        Schema::create('consultation_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('name');
            $table->string('path');
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('size');
            $table->timestamps();
        });

        Schema::create('saved_consultations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('consultation_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['user_id', 'consultation_id']);
        });

        Schema::create('question_responses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_question_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->json('answer');
            $table->timestamps();
            $table->unique(['consultation_question_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('question_responses');
        Schema::dropIfExists('saved_consultations');
        Schema::dropIfExists('consultation_documents');
        Schema::table('comments', fn (Blueprint $table) => $table->dropColumn('consented_at'));
        Schema::table('comment_replies', fn (Blueprint $table) => $table->dropColumn('is_official'));
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn(['stakeholder_type', 'district']));
        Schema::table('consultations', fn (Blueprint $table) => $table->dropColumn(['organization', 'summary', 'policy_text', 'image']));
    }
};
