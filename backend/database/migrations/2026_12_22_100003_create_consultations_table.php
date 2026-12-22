<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Consultations are soft-deleted, so comments, AI results and audit history stay intact.
     */
    public function up(): void
    {

        Schema::create('consultations', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->text('description');
            $table->text('objectives')->nullable();
            $table->foreignId('consultation_category_id')->constrained()->restrictOnDelete();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->dateTime('start_date')->nullable();
            $table->dateTime('end_date')->nullable();
            $table->string('status', 20)->default('draft');
            $table->string('visibility', 20)->default('public');
            $table->timestamps();
            $table->softDeletes();

            // Public listing: published + visible, newest / soonest closing first.
            $table->index(['status', 'visibility', 'start_date']);
            $table->index(['consultation_category_id', 'status']);
            $table->index('end_date');
        });

        $this->check('consultations', 'consultations_dates_check', 'end_date IS NULL OR start_date IS NULL OR end_date >= start_date');
    }

    public function down(): void
    {
        Schema::dropIfExists('consultations');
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
