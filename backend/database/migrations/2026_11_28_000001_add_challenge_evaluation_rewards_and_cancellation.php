<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->unsignedInteger('evaluation_points')->default(5)->change();
            $table->unsignedInteger('reserved_evaluation_points')->default(0)->after('evaluation_points');
        });

        Schema::table('challenge_submissions', function (Blueprint $table): void {
            $table->timestamp('ai_xp_awarded_at')->nullable()->after('ai_evaluated_at');
        });

        Schema::table('appointments', function (Blueprint $table): void {
            $table->foreignId('challenge_id')->nullable()->after('submission_id')->constrained()->nullOnDelete();
            $table->string('evaluation_point_status')->nullable()->after('status');
            $table->foreignId('cancelled_by_id')->nullable()->after('completed_at')->constrained('users')->nullOnDelete();
            $table->timestamp('cancelled_at')->nullable()->after('cancelled_by_id');
            $table->index(['challenge_id', 'user_id', 'status'], 'challenge_appointments_user_status_index');
        });
    }

    public function down(): void
    {
        Schema::table('appointments', function (Blueprint $table): void {
            $table->dropIndex('challenge_appointments_user_status_index');
            $table->dropForeign(['challenge_id']);
            $table->dropForeign(['cancelled_by_id']);
            $table->dropColumn(['challenge_id', 'evaluation_point_status', 'cancelled_by_id', 'cancelled_at']);
        });

        Schema::table('challenge_submissions', function (Blueprint $table): void {
            $table->dropColumn('ai_xp_awarded_at');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn('reserved_evaluation_points');
            $table->unsignedInteger('evaluation_points')->default(0)->change();
        });
    }
};
