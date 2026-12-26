<?php

use App\Http\Controllers\AdminApiController;
use App\Http\Controllers\AdminAuthController;
use App\Http\Controllers\ChallengeGenerationController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\UserPagesController;
use App\Http\Controllers\AiCoachController;
use App\Http\Controllers\ChallengeSubmissionController;
use App\Http\Controllers\PeerEvaluationController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\BillingController;
use App\Http\Controllers\StripeWebhookController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')->name('api.admin.')->group(function (): void {
    Route::post('/login', [AdminAuthController::class, 'login'])
        ->middleware('throttle:10,1')
        ->name('login');

    Route::middleware(['auth:sanctum', 'abilities:admin', 'role:admin'])->group(function (): void {
        Route::post('/logout', [AdminAuthController::class, 'logout'])->name('logout');
        Route::get('/me', [AdminApiController::class, 'me'])->name('me');
        Route::get('/dashboard', [AdminApiController::class, 'dashboard'])->name('dashboard');

        Route::get('/users', [AdminApiController::class, 'users'])->name('users.index');
        Route::post('/users', [AdminApiController::class, 'storeUser'])->name('users.store');
        Route::get('/users/{user}', [AdminApiController::class, 'showUser'])->name('users.show');
        Route::put('/users/{user}', [AdminApiController::class, 'updateUser'])->name('users.update');
        Route::patch('/users/{user}', [AdminApiController::class, 'updateUser'])->name('users.patch');
        Route::delete('/users/{user}', [AdminApiController::class, 'deleteUser'])->name('users.destroy');

        Route::post('/challenges/generate', ChallengeGenerationController::class)
            ->middleware('throttle:5,1')
            ->name('challenges.generate');
        Route::get('/challenges', [AdminApiController::class, 'challenges'])->name('challenges.index');
        Route::post('/challenges', [AdminApiController::class, 'storeChallenge'])->name('challenges.store');
        Route::get('/challenges/{challenge}', [AdminApiController::class, 'showChallenge'])->name('challenges.show');
        Route::put('/challenges/{challenge}', [AdminApiController::class, 'updateChallenge'])->name('challenges.update');
        Route::patch('/challenges/{challenge}', [AdminApiController::class, 'updateChallenge'])->name('challenges.patch');
        Route::delete('/challenges/{challenge}', [AdminApiController::class, 'deleteChallenge'])->name('challenges.destroy');

        Route::get('/appointments', [AdminApiController::class, 'appointments'])->name('appointments.index');
        Route::post('/appointments', [AdminApiController::class, 'storeAppointment'])->name('appointments.store');
        Route::get('/appointments/{appointment}', [AdminApiController::class, 'showAppointment'])->name('appointments.show');
        Route::put('/appointments/{appointment}', [AdminApiController::class, 'updateAppointment'])->name('appointments.update');
        Route::patch('/appointments/{appointment}', [AdminApiController::class, 'updateAppointment'])->name('appointments.patch');
        Route::delete('/appointments/{appointment}', [AdminApiController::class, 'deleteAppointment'])->name('appointments.destroy');

        Route::get('/shop-items', [AdminApiController::class, 'items'])->name('items.index');
        Route::post('/shop-items', [AdminApiController::class, 'storeItem'])->name('items.store');
        Route::get('/shop-items/{item}', [AdminApiController::class, 'showItem'])->name('items.show');
        Route::put('/shop-items/{item}', [AdminApiController::class, 'updateItem'])->name('items.update');
        Route::patch('/shop-items/{item}', [AdminApiController::class, 'updateItem'])->name('items.patch');
        Route::delete('/shop-items/{item}', [AdminApiController::class, 'deleteItem'])->name('items.destroy');

        Route::get('/evaluations', [AdminApiController::class, 'evaluations'])->name('evaluations.index');
        Route::get('/reports', [AdminApiController::class, 'reports'])->name('reports.index');
        Route::get('/reports/export', [AdminApiController::class, 'exportReports'])->name('reports.export');
        Route::get('/settings', [AdminApiController::class, 'settings'])->name('settings.index');
        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markRead']);
        Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    });
});

Route::prefix('user')->group(function (): void {
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
    Route::get('/challenges', [UserPagesController::class, 'challenges'])->name('api.user.challenges.index');
    Route::get('/challenges/{challenge}', [UserPagesController::class, 'challenge'])->whereNumber('challenge')->name('api.user.challenges.show');

    Route::middleware(['auth:user', 'role:user'])->group(function (): void {
        Route::get('/billing/status', [BillingController::class, 'status']);
        Route::post('/billing/checkout', [BillingController::class, 'checkout'])->middleware('throttle:5,1');
        Route::post('/billing/verify-checkout', [BillingController::class, 'verifyCheckout'])->middleware('throttle:10,1');
        Route::post('/billing/cancel', [BillingController::class, 'cancel'])->middleware('throttle:5,1');
        Route::post('/billing/portal', [BillingController::class, 'portal'])->middleware('throttle:5,1');
        Route::get('/me', function (\Illuminate\Http\Request $request) {
            $user = $request->user('user');
            return response()->json(['user' => $user]);
        });
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markRead']);
        Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
        Route::get('/profile', [UserPagesController::class, 'profile']);
        Route::patch('/profile', [UserPagesController::class, 'updateProfile']);
        Route::get('/progress', [UserPagesController::class, 'progress']);
        Route::get('/shop', [UserPagesController::class, 'shop']);
        Route::get('/shop-items/{item}', [UserPagesController::class, 'shopItem']);
        Route::post('/shop-items/{item}/purchase', [UserPagesController::class, 'purchaseShopItem']);
        Route::get('/inventory', [UserPagesController::class, 'inventory']);
        Route::post('/inventory/{item}/equip', [UserPagesController::class, 'equipShopItem']);
        Route::post('/challenges/generate', ChallengeGenerationController::class)->middleware('throttle:5,1')->name('api.user.challenges.generate');
        Route::post('/challenges', [UserPagesController::class, 'storeChallenge'])->name('api.user.challenges.store');
        Route::post('/challenges/{challenge}/publish', [UserPagesController::class, 'publishChallenge'])->whereNumber('challenge')->name('api.user.challenges.publish');
        Route::post('/challenges/{challenge}/tasks/{task}/submissions', [ChallengeSubmissionController::class, 'store'])->middleware('throttle:5,1');
        Route::post('/submissions/{submission}/evaluate', [ChallengeSubmissionController::class, 'evaluate'])->middleware('throttle:5,1');
        Route::get('/submissions/{submission}', [ChallengeSubmissionController::class, 'show']);
        Route::post('/coach/chat', AiCoachController::class)->middleware(['premium', 'throttle:20,1']);
        Route::get('/peer-evaluations', [PeerEvaluationController::class, 'index']);
        Route::post('/peer-evaluations/slots', [PeerEvaluationController::class, 'storeSlot']);
        Route::delete('/peer-evaluations/slots/{slot}', [PeerEvaluationController::class, 'destroySlot']);
        Route::post('/peer-evaluations/slots/{slot}/book', [PeerEvaluationController::class, 'book']);
        Route::post('/peer-evaluations/appointments/{appointment}/cancel', [PeerEvaluationController::class, 'cancel']);
        Route::post('/peer-evaluations/appointments/{appointment}/complete', [PeerEvaluationController::class, 'complete']);
    });
});

Route::post('/webhooks/stripe', StripeWebhookController::class)
    ->middleware('throttle:120,1')
    ->name('stripe.webhook');
