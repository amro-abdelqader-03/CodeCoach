<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('appointments', function (Blueprint $table): void {
            $table->dropForeign(['evaluation_slot_id']);
        });

        Schema::table('appointments', function (Blueprint $table): void {
            $table->dropUnique(['evaluation_slot_id']);
            $table->index('evaluation_slot_id', 'appointments_evaluation_slot_id_index');
        });

        Schema::table('appointments', function (Blueprint $table): void {
            $table->foreign('evaluation_slot_id', 'appointments_evaluation_slot_id_foreign')
                ->references('id')
                ->on('evaluation_slots')
                ->nullOnDelete();
            $table->json('human_criteria')->nullable()->after('human_score');
        });
    }

    public function down(): void
    {
        Schema::table('appointments', function (Blueprint $table): void {
            $table->dropForeign(['evaluation_slot_id']);
        });

        Schema::table('appointments', function (Blueprint $table): void {
            $table->dropIndex('appointments_evaluation_slot_id_index');
            $table->dropColumn('human_criteria');
            $table->unique('evaluation_slot_id');
        });

        Schema::table('appointments', function (Blueprint $table): void {
            $table->foreign('evaluation_slot_id', 'appointments_evaluation_slot_id_foreign')
                ->references('id')
                ->on('evaluation_slots')
                ->nullOnDelete();
        });
    }
};
