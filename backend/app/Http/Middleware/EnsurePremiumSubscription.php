<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePremiumSubscription
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user('user');

        if (! $user || ! $user->hasPremiumAccess()) {
            return response()->json([
                'message' => 'AI Coach is a Premium feature. Upgrade your plan to continue.',
                'code' => 'premium_required',
            ], Response::HTTP_FORBIDDEN);
        }

        return $next($request);
    }
}
