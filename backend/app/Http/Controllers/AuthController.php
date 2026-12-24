<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Notifications\SmartCoachNotification;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::guard('user')->attempt($credentials + ['role' => 'user'], $request->boolean('remember'))) {
            return response()->json(['message' => 'The provided email or password is incorrect.'], 422);
        }

        $request->session()->regenerate();
        $user = $request->user('user');
        return response()->json(['user' => $user]);
    }

    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);
        $user = User::create($data + ['role' => 'user']);
        Auth::guard('user')->login($user);
        $request->session()->regenerate();
        User::where('role', 'admin')->each(fn (User $admin) => $admin->notify(new SmartCoachNotification('New user registered', "{$user->name} joined Smart Coach.", 'user_registered', $user->id, 'user')));
        return response()->json(['user' => $user], 201);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('user')->logout();
        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['message' => 'Signed out.']);
    }
}
