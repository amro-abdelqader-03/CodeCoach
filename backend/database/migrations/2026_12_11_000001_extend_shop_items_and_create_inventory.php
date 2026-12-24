<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('shop_items', function (Blueprint $table): void {
            $table->string('type')->default('sticker')->change();
            $table->text('description')->nullable();
            $table->json('theme_config')->nullable();
        });

        Schema::create('user_shop_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('shop_item_id')->constrained()->cascadeOnDelete();
            $table->boolean('is_equipped')->default(false);
            $table->timestamps();
            $table->unique(['user_id', 'shop_item_id']);
            $table->index(['user_id', 'is_equipped']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_shop_items');
        Schema::table('shop_items', function (Blueprint $table): void {
            $table->dropColumn(['description', 'theme_config']);
            $table->enum('type', ['sticker', 'avatar'])->default('sticker')->change();
        });
    }
};
