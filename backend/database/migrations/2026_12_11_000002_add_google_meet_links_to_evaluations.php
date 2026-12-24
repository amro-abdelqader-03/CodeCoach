<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('evaluation_slots', fn (Blueprint $table) => $table->string('google_meet_link')->nullable());
        Schema::table('appointments', function (Blueprint $table): void {
            $table->string('google_meet_link')->nullable();
            $table->timestamp('meeting_notified_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('appointments', fn (Blueprint $table) => $table->dropColumn(['google_meet_link', 'meeting_notified_at']));
        Schema::table('evaluation_slots', fn (Blueprint $table) => $table->dropColumn('google_meet_link'));
    }
};
