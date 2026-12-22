<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * normalized_keyword (lower-case, trimmed) + language is unique, so \"Metro\" and\n\"metro \" map to one keyword row.
     */
    public function up(): void
    {

        Schema::create('keywords', function (Blueprint $table) {
            $table->id();
            $table->string('keyword', 120);
            $table->string('normalized_keyword', 120);
            $table->string('language', 10)->default('en');
            $table->string('source', 20)->default('ai')->index();
            $table->timestamps();

            $table->unique(['normalized_keyword', 'language']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('keywords');
    }
};
