<?php

use App\Http\Controllers\{AdminFrontendController,AiCoachController,AuthController,ChallengeGenerationController,ChallengeSubmissionController,PeerEvaluationController,UserPagesController};
use Illuminate\Support\Facades\Route;

Route::get('/login',[AuthController::class,'loginForm'])->name('login');
Route::post('/login',[AuthController::class,'login'])->middleware('throttle:10,1')->name('login.store');
Route::get('/admin/login', [AdminFrontendController::class, 'login'])->name('admin.login');
Route::get('/login.html', [AdminFrontendController::class, 'login'])->name('admin.login.page');
Route::get('/admin', [AdminFrontendController::class, 'index'])->name('admin.dashboard');
Route::get('/admin-assets/{type}/{path}', [AdminFrontendController::class, 'asset'])
    ->where('path', '.*')
    ->name('admin.assets');
Route::get('/admin/{page}', [AdminFrontendController::class, 'page'])
    ->where('page', '[A-Za-z0-9._-]+')
    ->name('admin.page');
Route::get('/register',[AuthController::class,'registerForm'])->name('register');
Route::post('/register',[AuthController::class,'register'])->middleware('throttle:5,1')->name('register.store');
Route::post('/logout',[AuthController::class,'logout'])->middleware('auth')->name('logout');

Route::view('/', 'pages.home')->name('home');
Route::view('/how-it-works', 'pages.how_it_works')->name('how-it-works');
Route::get('/gamification',[UserPagesController::class,'progress'])->middleware(['auth','role:user'])->name('gamification');
Route::get('/shop',[UserPagesController::class,'shop'])->middleware(['auth','role:user'])->name('shop');
Route::get('/challenges',[UserPagesController::class,'challenges'])->name('challenges.index');
Route::view('/challenges/create', 'pages.create_challenge')->middleware(['auth','role:user'])->name('challenges.create');
Route::post('/challenges/generate', ChallengeGenerationController::class)->middleware(['auth','role:user|admin','throttle:5,1'])->name('challenges.generate');
Route::post('/challenges', [UserPagesController::class, 'storeChallenge'])->middleware(['auth','role:user'])->name('challenges.store');
Route::post('/challenges/{challenge}/publish', [UserPagesController::class, 'publishChallenge'])->middleware(['auth','role:user'])->name('challenges.publish');
Route::get('/challenges/{challenge}',[UserPagesController::class,'challenge'])->name('challenges.show');
Route::view('/ai-evaluation', 'pages.ai_evaluation')->name('ai-evaluation');
Route::post('/ai-coach/chat', AiCoachController::class)->middleware(['auth', 'role:user', 'throttle:20,1'])->name('ai-coach.chat');
Route::middleware(['auth','role:user'])->group(function (): void {
    Route::post('/challenges/{challenge}/tasks/{task}/submissions', [ChallengeSubmissionController::class, 'store'])->middleware('throttle:5,1')->name('submissions.store');
    Route::post('/submissions/{submission}/evaluate', [ChallengeSubmissionController::class, 'evaluate'])->middleware('throttle:5,1')->name('submissions.evaluate');
    Route::get('/ai-evaluation/{submission}', [ChallengeSubmissionController::class, 'show'])->name('ai-evaluation.result');

    Route::get('/peer-evaluations', [PeerEvaluationController::class, 'index'])->name('peer-evaluations.index');
    Route::post('/peer-evaluations/slots', [PeerEvaluationController::class, 'storeSlot'])->name('peer-evaluations.slots.store');
    Route::delete('/peer-evaluations/slots/{slot}', [PeerEvaluationController::class, 'destroySlot'])->name('peer-evaluations.slots.destroy');
    Route::post('/peer-evaluations/slots/{slot}/book', [PeerEvaluationController::class, 'book'])->name('peer-evaluations.book');
    Route::post('/peer-evaluations/appointments/{appointment}/cancel', [PeerEvaluationController::class, 'cancel'])->name('peer-evaluations.appointments.cancel');
    Route::post('/peer-evaluations/appointments/{appointment}/complete', [PeerEvaluationController::class, 'complete'])->name('peer-evaluations.appointments.complete');
});
Route::get('/profile',[UserPagesController::class,'profile'])->middleware(['auth','role:user'])->name('profile');
