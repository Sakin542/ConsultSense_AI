<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {

        Schema::create('consultation_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->constrained()->cascadeOnDelete();
            $table->text('question_text');
            $table->string('question_type', 30)->default('textarea');
            $table->json('options')->nullable();
            $table->boolean('is_required')->default(false);
            $table->unsignedSmallInteger('display_order')->default(0);
            $table->string('status', 20)->default('active');
            $table->timestamps();

            $table->index(['consultation_id', 'status', 'display_order'], 'questions_consultation_status_order_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('consultation_questions');
    }
};
