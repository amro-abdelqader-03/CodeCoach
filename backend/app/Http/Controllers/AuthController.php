<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($credentials + ['role' => 'user'], $request->boolean('remember'))) {
            return response()->json(['message' => 'The provided email or password is incorrect.'], 422);
        }

        $request->session()->regenerate();
        $user = $request->user();
        $user->setAttribute('available_evaluation_points', $user->available_evaluation_points);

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
        Auth::login($user);
        $request->session()->regenerate();
        $user->setAttribute('available_evaluation_points', $user->available_evaluation_points);

        return response()->json(['user' => $user], 201);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Signed out.']);
    }
}
