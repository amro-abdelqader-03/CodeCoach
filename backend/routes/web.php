<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Laravel only serves the API. Browser navigation belongs to the React application.
Route::get('/{path?}', function (Request $request, ?string $path = null) {
    $frontend = rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/');
    $target = $frontend.'/'.ltrim((string) $path, '/');
    if ($request->getQueryString()) $target .= '?'.$request->getQueryString();

    return redirect()->away($target);
})->where('path', '.*');
