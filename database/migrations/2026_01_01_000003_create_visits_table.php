<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('visits', function (Blueprint $t) {
            $t->id();
            $t->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $t->foreignId('episode_id')->nullable()->constrained()->nullOnDelete();
            $t->string('registration_no', 60)->index();
            $t->string('visit_no', 60)->nullable();
            $t->string('sep_no', 80)->nullable();
            $t->date('visit_date');
            $t->string('unit_name', 100)->nullable();
            $t->text('notes')->nullable();
            $t->timestamps();
        });

        Schema::table('assessments', function (Blueprint $t) {
            $t->foreignId('visit_id')->nullable()->after('period_id')->constrained('visits')->nullOnDelete();
        });

        Schema::table('therapy_sessions', function (Blueprint $t) {
            $t->foreignId('visit_id')->nullable()->after('protocol_id')->constrained('visits')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('therapy_sessions', function (Blueprint $t) {
            $t->dropConstrainedForeignId('visit_id');
        });
        Schema::table('assessments', function (Blueprint $t) {
            $t->dropConstrainedForeignId('visit_id');
        });
        Schema::dropIfExists('visits');
    }
};
