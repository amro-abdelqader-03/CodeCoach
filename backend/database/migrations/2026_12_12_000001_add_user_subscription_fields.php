<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('subscription_status')->default('free')->after('plan');
            $table->string('stripe_customer_id')->nullable()->unique()->after('subscription_status');
            $table->string('stripe_subscription_id')->nullable()->unique()->after('stripe_customer_id');
            $table->string('stripe_checkout_session_id')->nullable()->index()->after('stripe_subscription_id');
            $table->timestamp('subscription_ends_at')->nullable()->after('stripe_checkout_session_id');
            $table->boolean('subscription_cancel_at_period_end')->default(false)->after('subscription_ends_at');
        });

        Schema::create('stripe_webhook_events', function (Blueprint $table): void {
            $table->string('id')->primary();
            $table->string('type');
            $table->timestamp('processed_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stripe_webhook_events');
        Schema::table('users', function (Blueprint $table): void {
            $table->dropUnique(['stripe_customer_id']);
            $table->dropUnique(['stripe_subscription_id']);
            $table->dropIndex(['stripe_checkout_session_id']);
            $table->dropColumn([
                'subscription_status', 'stripe_customer_id', 'stripe_subscription_id',
                'stripe_checkout_session_id', 'subscription_ends_at', 'subscription_cancel_at_period_end',
            ]);
        });
    }
};
